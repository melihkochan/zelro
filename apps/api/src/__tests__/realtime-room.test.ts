import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { GroupRoomEngine } from '../modules/realtime/room-engine';
import { createMemoryStore } from './memory-store';

const TEST_SECRET = 'test-edge-jwt-secret-32-chars-minimum';

describe('@zelro/api realtime group room engine & routes', () => {
  it('handles messages, poll vote switching, emoji reactions, and memories in GroupRoomEngine', () => {
    const engine = new GroupRoomEngine('grp-trip');

    const textMsg = engine.addMessage({
      senderUserId: 'usr-1',
      senderName: 'Melih',
      kind: 'text',
      text: 'Selam ekip!',
    });
    expect(textMsg.kind).toBe('text');

    engine.toggleReaction(textMsg.id, '🔥', 'usr-2');
    engine.toggleReaction(textMsg.id, '🔥', 'usr-1');
    expect(engine.getSnapshot().messages[0]?.reactions[0]?.userIds).toEqual([
      'usr-2',
      'usr-1',
    ]);

    engine.toggleReaction(textMsg.id, '🔥', 'usr-2');
    expect(engine.getSnapshot().messages[0]?.reactions[0]?.userIds).toEqual(['usr-1']);

    const pollMsg = engine.addMessage({
      senderUserId: 'usr-1',
      senderName: 'Melih',
      kind: 'poll',
      pollQuestion: 'Akşam yemeği nerede?',
      pollOptions: ['Sapanca Göl Evi', 'Maşukiye Şelale'],
    });
    expect(pollMsg.pollOptions).toHaveLength(2);

    engine.votePoll(pollMsg.id, 'opt-1', 'usr-2');
    engine.votePoll(pollMsg.id, 'opt-2', 'usr-2');
    const updatedPoll = engine.getSnapshot().messages.find((m) => m.id === pollMsg.id);
    expect(updatedPoll?.pollOptions?.[0]?.voterIds).toEqual([]);
    expect(updatedPoll?.pollOptions?.[1]?.voterIds).toEqual(['usr-2']);

    const memory = engine.addMemory({
      placeId: 'plc-5',
      authorUserId: 'usr-1',
      photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb',
      caption: 'Gün doğumu manzarası',
      mood: 'manzara',
    });
    expect(memory.caption).toBe('Gün doğumu manzarası');
    expect(engine.getSnapshot().memories).toHaveLength(1);
  });

  it('serves /v1/realtime/groups/:groupId/feed, POST /messages, and 426 for non-WS upgrade', async () => {
    const app = createApp({ store: createMemoryStore(), jwtSecret: TEST_SECRET });

    const wsRes = await app.request('/v1/realtime/groups/grp-trip/ws');
    expect(wsRes.status).toBe(426);

    const postRes = await app.request('/v1/realtime/groups/grp-trip/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderUserId: 'usr-1',
        senderName: 'Melih Koçhan',
        kind: 'text',
        text: 'Sapanca çıkış saati netleşti!',
      }),
    });
    expect(postRes.status).toBe(201);

    const feedRes = await app.request('/v1/realtime/groups/grp-trip/feed');
    expect(feedRes.status).toBe(200);
    const json = (await feedRes.json()) as {
      ok: boolean;
      snapshot: { messages: Array<{ text?: string }> };
    };
    expect(json.ok).toBe(true);
    expect(
      json.snapshot.messages.some((m) => m.text === 'Sapanca çıkış saati netleşti!'),
    ).toBe(true);
  });
});
