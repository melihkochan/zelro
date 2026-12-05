import { Hono } from 'hono';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { GroupRoomEngine } from './room-engine';
import type { AppEnv } from '../../types/env';

const postMessageSchema = z.object({
  senderUserId: z.string().min(1),
  senderName: z.string().min(1),
  kind: z.enum(['text', 'memory', 'place', 'expense', 'poll']),
  text: z.string().max(1200).optional(),
  memoryId: z.string().optional(),
  placeId: z.string().optional(),
  expenseId: z.string().optional(),
  pollQuestion: z.string().max(240).optional(),
  pollOptions: z.array(z.string().min(1).max(120)).max(6).optional(),
});

const localRooms = new Map<string, GroupRoomEngine>();

function getLocalRoom(groupId: string): GroupRoomEngine {
  let room = localRooms.get(groupId);
  if (!room) {
    room = new GroupRoomEngine(groupId);
    localRooms.set(groupId, room);
  }
  return room;
}

export function createRealtimeRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();

  router.get('/groups/:groupId/ws', async (c) => {
    const groupId = c.req.param('groupId');
    const upgradeHeader = c.req.header('Upgrade')?.toLowerCase();
    const namespace = c.env?.GROUP_ROOM;

    if (namespace && upgradeHeader === 'websocket') {
      const id = namespace.idFromName(groupId);
      const stub = namespace.get(id);
      return stub.fetch(c.req.raw);
    }

    return c.json(
      {
        ok: false,
        transport: 'websocket',
        groupId,
        durableObjectReady: Boolean(namespace),
        message: 'Upgrade: websocket header required for live GroupRoomDO stream',
      },
      426,
    );
  });

  router.get('/groups/:groupId/feed', async (c) => {
    const groupId = c.req.param('groupId');
    const namespace = c.env?.GROUP_ROOM;

    if (namespace) {
      const id = namespace.idFromName(groupId);
      const stub = namespace.get(id);
      return stub.fetch(new Request('https://do.internal/feed', { method: 'GET' }));
    }

    const room = getLocalRoom(groupId);
    return c.json({
      ok: true,
      durableObject: false,
      onlineCount: room.getOnlineUserIds().length,
      snapshot: room.getSnapshot(),
    });
  });

  router.post('/groups/:groupId/messages', async (c) => {
    const groupId = c.req.param('groupId');
    const rawBody = await c.req.json().catch(() => null);
    const parsed = postMessageSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Geçersiz sohbet mesajı verisi', {
        issues: parsed.error.issues,
      });
    }

    const namespace = c.env?.GROUP_ROOM;
    if (namespace) {
      const id = namespace.idFromName(groupId);
      const stub = namespace.get(id);
      return stub.fetch(
        new Request('https://do.internal/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(parsed.data),
        }),
      );
    }

    const room = getLocalRoom(groupId);
    const message = room.addMessage(parsed.data);
    return c.json({ ok: true, message }, 201);
  });

  return router;
}
