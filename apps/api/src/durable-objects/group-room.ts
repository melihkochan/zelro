import { DurableObject } from 'cloudflare:workers';
import {
  GroupRoomEngine,
  type AddRoomMemoryInput,
  type AddRoomMessageInput,
} from '../modules/realtime/room-engine';
import type { EnvBindings } from '../types/env';

type ClientWsMessage =
  | { type: 'presence.join'; userId: string }
  | { type: 'chat.message'; payload: AddRoomMessageInput }
  | { type: 'chat.reaction'; messageId: string; emoji: string; userId: string }
  | { type: 'chat.poll_vote'; messageId: string; optionId: string; userId: string }
  | { type: 'memory.added'; payload: AddRoomMemoryInput };

/**
 * Per-group stateful coordinator using Durable Object SQLite storage + WebSocket Hibernation.
 */
export class GroupRoomDO extends DurableObject<EnvBindings> {
  private engine: GroupRoomEngine;

  constructor(ctx: DurableObjectState, env: EnvBindings) {
    super(ctx, env);
    this.engine = new GroupRoomEngine(ctx.id.toString());

    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          kind TEXT NOT NULL,
          payload TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `);

      const rows = this.ctx.storage.sql
        .exec<{ kind: string; payload: string }>(
          'SELECT kind, payload FROM room_events ORDER BY id ASC',
        )
        .toArray();

      for (const row of rows) {
        this.engine.applyStoredEvent(row.kind, row.payload);
      }
    });
  }

  private appendEvent(kind: string, payload: unknown): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO room_events (kind, payload, created_at) VALUES (?, ?, ?)',
      kind,
      JSON.stringify(payload),
      new Date().toISOString(),
    );
  }

  private broadcast(event: Record<string, unknown>): void {
    const serialized = JSON.stringify(event);
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(serialized);
      } catch {
        // Ignore closed sockets
      }
    }
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
      this.ctx.acceptWebSocket(server);
      server.send(
        JSON.stringify({
          type: 'room.snapshot',
          snapshot: this.engine.getSnapshot(),
          onlineCount: Math.max(1, this.ctx.getWebSockets().length),
        }),
      );
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'GET' && url.pathname.endsWith('/feed')) {
      return Response.json({
        ok: true,
        durableObject: true,
        onlineCount: this.ctx.getWebSockets().length,
        snapshot: this.engine.getSnapshot(),
      });
    }

    if (request.method === 'POST' && url.pathname.endsWith('/messages')) {
      const body = (await request.json()) as AddRoomMessageInput;
      const created = this.engine.addMessage(body);
      this.appendEvent('message.added', created);
      this.broadcast({ type: 'chat.message', message: created });
      return Response.json({ ok: true, message: created }, { status: 201 });
    }

    return Response.json({ error: 'Not Found' }, { status: 404 });
  }

  override async webSocketMessage(
    ws: WebSocket,
    raw: string | ArrayBuffer,
  ): Promise<void> {
    const text =
      typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    let parsed: ClientWsMessage;
    try {
      parsed = JSON.parse(text) as ClientWsMessage;
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON payload' }));
      return;
    }

    if (parsed.type === 'presence.join') {
      const onlineUserIds = this.engine.setUserOnline(parsed.userId, true);
      this.broadcast({
        type: 'presence.count',
        onlineUserIds,
        onlineCount: Math.max(onlineUserIds.length, this.ctx.getWebSockets().length),
      });
      return;
    }

    if (parsed.type === 'chat.message') {
      const message = this.engine.addMessage(parsed.payload);
      this.appendEvent('message.added', message);
      this.broadcast({ type: 'chat.message', message });
      return;
    }

    if (parsed.type === 'chat.reaction') {
      const updated = this.engine.toggleReaction(
        parsed.messageId,
        parsed.emoji,
        parsed.userId,
      );
      if (updated) {
        this.appendEvent('reaction.toggled', {
          messageId: parsed.messageId,
          emoji: parsed.emoji,
          userId: parsed.userId,
        });
        this.broadcast({ type: 'chat.reaction', message: updated });
      }
      return;
    }

    if (parsed.type === 'chat.poll_vote') {
      const updated = this.engine.votePoll(
        parsed.messageId,
        parsed.optionId,
        parsed.userId,
      );
      if (updated) {
        this.appendEvent('poll.voted', {
          messageId: parsed.messageId,
          optionId: parsed.optionId,
          userId: parsed.userId,
        });
        this.broadcast({ type: 'chat.poll_vote', message: updated });
      }
      return;
    }

    if (parsed.type === 'memory.added') {
      const memory = this.engine.addMemory(parsed.payload);
      this.appendEvent('memory.added', memory);
      this.broadcast({ type: 'memory.added', memory });
    }
  }

  override async webSocketClose(): Promise<void> {
    this.broadcast({
      type: 'presence.count',
      onlineUserIds: this.engine.getOnlineUserIds(),
      onlineCount: this.ctx.getWebSockets().length,
    });
  }
}
