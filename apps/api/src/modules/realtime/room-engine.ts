export type RoomMessageKind = 'text' | 'memory' | 'place' | 'expense' | 'poll';

export interface RoomReaction {
  emoji: string;
  userIds: string[];
}

export interface RoomPollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface RoomChatMessage {
  id: string;
  groupId: string;
  senderUserId: string;
  senderName: string;
  kind: RoomMessageKind;
  text?: string;
  memoryId?: string;
  placeId?: string;
  expenseId?: string;
  pollQuestion?: string;
  pollOptions?: RoomPollOption[];
  createdAt: string;
  reactions: RoomReaction[];
}

export interface RoomMemory {
  id: string;
  groupId: string;
  placeId?: string;
  authorUserId: string;
  photoUrl: string;
  caption: string;
  mood: string;
  createdAt: string;
}

export interface RoomSnapshot {
  groupId: string;
  messages: RoomChatMessage[];
  memories: RoomMemory[];
  onlineUserIds: string[];
}

export interface AddRoomMessageInput {
  senderUserId: string;
  senderName: string;
  kind: RoomMessageKind;
  text?: string;
  memoryId?: string;
  placeId?: string;
  expenseId?: string;
  pollQuestion?: string;
  pollOptions?: string[];
}

export interface AddRoomMemoryInput {
  placeId?: string;
  authorUserId: string;
  photoUrl: string;
  caption: string;
  mood: string;
}

/**
 * Platform-agnostic in-memory coordinator for a single group room.
 * Shared between the Cloudflare Durable Object (backed by SQLite event log)
 * and the local Node/Vitest fallback store.
 */
export class GroupRoomEngine {
  private readonly groupId: string;
  private messages: RoomChatMessage[] = [];
  private memories: RoomMemory[] = [];
  private readonly onlineUsers = new Set<string>();

  constructor(groupId: string) {
    this.groupId = groupId;
  }

  setUserOnline(userId: string, online: boolean): string[] {
    if (online) {
      this.onlineUsers.add(userId);
    } else {
      this.onlineUsers.delete(userId);
    }
    return this.getOnlineUserIds();
  }

  getOnlineUserIds(): string[] {
    return Array.from(this.onlineUsers);
  }

  addMessage(input: AddRoomMessageInput): RoomChatMessage {
    const now = new Date().toISOString();
    const message: RoomChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      groupId: this.groupId,
      senderUserId: input.senderUserId,
      senderName: input.senderName,
      kind: input.kind,
      text: input.text,
      memoryId: input.memoryId,
      placeId: input.placeId,
      expenseId: input.expenseId,
      pollQuestion: input.pollQuestion,
      pollOptions:
        input.kind === 'poll' && input.pollOptions
          ? input.pollOptions.map((label, idx) => ({
              id: `opt-${idx + 1}`,
              label,
              voterIds: [],
            }))
          : undefined,
      createdAt: now,
      reactions: [],
    };
    this.messages.push(message);
    return message;
  }

  toggleReaction(
    messageId: string,
    emoji: string,
    userId: string,
  ): RoomChatMessage | null {
    const msg = this.messages.find((item) => item.id === messageId);
    if (!msg) return null;

    const existing = msg.reactions.find((r) => r.emoji === emoji);
    if (!existing) {
      msg.reactions.push({ emoji, userIds: [userId] });
      return msg;
    }

    if (existing.userIds.includes(userId)) {
      existing.userIds = existing.userIds.filter((id) => id !== userId);
      if (existing.userIds.length === 0) {
        msg.reactions = msg.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      existing.userIds.push(userId);
    }
    return msg;
  }

  votePoll(
    messageId: string,
    optionId: string,
    userId: string,
  ): RoomChatMessage | null {
    const msg = this.messages.find(
      (item) => item.id === messageId && item.kind === 'poll',
    );
    if (!msg || !msg.pollOptions) return null;

    const targetExists = msg.pollOptions.some((opt) => opt.id === optionId);
    if (!targetExists) return null;

    for (const opt of msg.pollOptions) {
      opt.voterIds = opt.voterIds.filter((id) => id !== userId);
      if (opt.id === optionId) {
        opt.voterIds.push(userId);
      }
    }
    return msg;
  }

  addMemory(input: AddRoomMemoryInput): RoomMemory {
    const memory: RoomMemory = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      groupId: this.groupId,
      placeId: input.placeId,
      authorUserId: input.authorUserId,
      photoUrl: input.photoUrl,
      caption: input.caption,
      mood: input.mood,
      createdAt: new Date().toISOString(),
    };
    this.memories.unshift(memory);
    return memory;
  }

  applyStoredEvent(kind: string, payloadJson: string): void {
    try {
      const payload = JSON.parse(payloadJson) as Record<string, unknown>;
      if (kind === 'message.added') {
        this.messages.push(payload as unknown as RoomChatMessage);
      } else if (kind === 'memory.added') {
        this.memories.unshift(payload as unknown as RoomMemory);
      } else if (kind === 'reaction.toggled') {
        const { messageId, emoji, userId } = payload as {
          messageId: string;
          emoji: string;
          userId: string;
        };
        this.toggleReaction(messageId, emoji, userId);
      } else if (kind === 'poll.voted') {
        const { messageId, optionId, userId } = payload as {
          messageId: string;
          optionId: string;
          userId: string;
        };
        this.votePoll(messageId, optionId, userId);
      }
    } catch {
      // Ignore malformed historical log lines
    }
  }

  getSnapshot(): RoomSnapshot {
    return {
      groupId: this.groupId,
      messages: [...this.messages],
      memories: [...this.memories],
      onlineUserIds: this.getOnlineUserIds(),
    };
  }
}
