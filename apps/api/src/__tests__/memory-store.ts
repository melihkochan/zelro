import {
  calculateMemberBalances,
  generateZelroPublicId,
  simplifyDebts,
  splitEqually,
  type MemberRole,
  type PlanTier,
} from '@zelro/shared';
import { AppError } from '../lib/errors';
import type {
  ApiStore,
  AuditLogRecord,
  ExpenseRecord,
  FriendshipRecord,
  GroupMemberRecord,
  GroupRecord,
  SavedPlaceRecord,
  SettlementRecord,
  TripStopRecord,
  UserLocationRecord,
  UserRecord,
} from '../services/data-store';

export function createMemoryStore(): ApiStore {
  const users = new Map<string, UserRecord>();
  const otps = new Map<string, { codeHash: string; expiresAt: Date; consumed: boolean }>();
  const groups = new Map<string, GroupRecord>();
  const members: GroupMemberRecord[] = [];
  const expenses: ExpenseRecord[] = [];
  const settlements: SettlementRecord[] = [];
  const audits: AuditLogRecord[] = [];
  const friendships: FriendshipRecord[] = [];
  const locations = new Map<string, UserLocationRecord>();
  const locationShareModes = new Map<string, UserLocationRecord['shareMode']>();
  const savedPlaces: SavedPlaceRecord[] = [];
  const tripStops: TripStopRecord[] = [];

  return {
    async createOtpCode(email, codeHash, expiresAt) {
      otps.set(email, { codeHash, expiresAt, consumed: false });
    },
    async consumeOtpCode(email, codeHash) {
      const entry = otps.get(email);
      if (!entry || entry.consumed || entry.codeHash !== codeHash) return false;
      if (entry.expiresAt.getTime() < Date.now()) return false;
      entry.consumed = true;
      return true;
    },
    async findOrCreateUserByEmail(email) {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      const user: UserRecord = {
        id: globalThis.crypto.randomUUID(),
        publicId: generateZelroPublicId(),
        email,
        emailVerifiedAt: new Date(),
        firstName: 'Zelro',
        lastName: 'Member',
        username: `user_${Math.floor(1000 + Math.random() * 9000)}`,
        avatarUrl: null,
        defaultCurrency: 'TRY',
        lastNameChangeAt: null,
        planTier: 'free',
        createdAt: new Date(),
      };
      users.set(user.id, user);
      locationShareModes.set(user.id, 'trip_only');
      return user;
    },
    async getUserById(userId) {
      return users.get(userId) ?? null;
    },
    async updateUserProfile(userId, input) {
      const user = users.get(userId);
      if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

      const nameChanged =
        user.firstName !== input.firstName || user.lastName !== input.lastName;
      if (nameChanged && user.lastNameChangeAt) {
        const hours = (Date.now() - user.lastNameChangeAt.getTime()) / (1000 * 60 * 60);
        if (hours < 24 * 14) {
          throw new AppError(
            429,
            'NAME_CHANGE_COOLDOWN',
            'Display name can only be changed once every 14 days to prevent impersonation',
          );
        }
      }

      const updated: UserRecord = {
        ...user,
        firstName: input.firstName,
        lastName: input.lastName,
        username: input.username,
        defaultCurrency: input.defaultCurrency ?? user.defaultCurrency,
        lastNameChangeAt: nameChanged ? new Date() : user.lastNameChangeAt,
      };
      users.set(userId, updated);
      return updated;
    },
    async getUserPlanTier(userId) {
      return users.get(userId)?.planTier ?? 'free';
    },
    async setUserPlanTier(userId, planTier: PlanTier) {
      const user = users.get(userId);
      if (user) {
        user.planTier = planTier;
      }
    },
    async countUserActiveGroups(userId) {
      return members.filter((m) => m.userId === userId && m.bannedAt === null).length;
    },
    async listUserGroups(userId) {
      return members
        .filter((m) => m.userId === userId && m.bannedAt === null)
        .map((m) => {
          const g = groups.get(m.groupId)!;
          return { ...g, role: m.role };
        });
    },
    async createGroup(input) {
      const group: GroupRecord = {
        id: globalThis.crypto.randomUUID(),
        name: input.name,
        description: input.description ?? null,
        type: input.type,
        currency: input.currency,
        inviteCode: input.inviteCode,
        approvalRequired: input.approvalRequired,
        createdByUserId: input.ownerUserId,
        archivedAt: null,
        createdAt: new Date(),
      };
      groups.set(group.id, group);
      members.push({
        id: globalThis.crypto.randomUUID(),
        groupId: group.id,
        userId: input.ownerUserId,
        role: 'owner' as MemberRole,
        joinedAt: new Date(),
        bannedAt: null,
      });
      return group;
    },
    async getGroupById(groupId) {
      return groups.get(groupId) ?? null;
    },
    async getGroupByInviteCode(inviteCode) {
      for (const g of groups.values()) {
        if (g.inviteCode === inviteCode) return g;
      }
      return null;
    },
    async getGroupMembership(groupId, userId) {
      return members.find((m) => m.groupId === groupId && m.userId === userId) ?? null;
    },
    async joinGroupDirectOrRequest(input) {
      if (input.approvalRequired) return { status: 'pending_approval' };
      members.push({
        id: globalThis.crypto.randomUUID(),
        groupId: input.groupId,
        userId: input.userId,
        role: 'member',
        joinedAt: new Date(),
        bannedAt: null,
      });
      return { status: 'joined' };
    },
    async rotateGroupInviteCode(groupId, _actorUserId, nextCode) {
      const group = groups.get(groupId)!;
      group.inviteCode = nextCode;
      return group;
    },
    async listGroupAuditLogs(groupId) {
      return audits.filter((a) => a.groupId === groupId);
    },
    async listGroupExpenses(groupId) {
      return expenses.filter((e) => e.groupId === groupId);
    },
    async createExpense(input) {
      const record: ExpenseRecord = {
        id: globalThis.crypto.randomUUID(),
        groupId: input.groupId,
        categoryId: input.categoryId ?? null,
        paidByUserId: input.paidByUserId,
        createdByUserId: input.createdByUserId,
        title: input.title,
        note: input.note ?? null,
        amountMinor: input.amountMinor,
        currency: input.currency,
        splitMethod: input.splitMethod,
        occurredAt: input.occurredAt ?? new Date(),
        splits: input.splits,
      };
      expenses.push(record);
      audits.unshift({
        id: globalThis.crypto.randomUUID(),
        groupId: input.groupId,
        actorUserId: input.createdByUserId,
        action: 'expense.created',
        entityType: 'expense',
        entityId: record.id,
        diffJson: { title: record.title, amountMinor: record.amountMinor },
        createdAt: new Date(),
      });
      return record;
    },
    async listGroupSettlements(groupId) {
      return settlements.filter((s) => s.groupId === groupId);
    },
    async createSettlement(input) {
      const record: SettlementRecord = {
        id: globalThis.crypto.randomUUID(),
        groupId: input.groupId,
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        amountMinor: input.amountMinor,
        currency: input.currency,
        note: input.note ?? null,
        settledAt: new Date(),
      };
      settlements.push(record);
      audits.unshift({
        id: globalThis.crypto.randomUUID(),
        groupId: input.groupId,
        actorUserId: input.actorUserId,
        action: 'settlement.recorded',
        entityType: 'settlement',
        entityId: record.id,
        diffJson: { amountMinor: record.amountMinor },
        createdAt: new Date(),
      });
      return record;
    },
    async findUserByIdentifier(identifier) {
      const clean = identifier.trim();
      const upper = clean.toUpperCase();
      const handle = clean.replace(/^@/, '').toLowerCase();
      for (const u of users.values()) {
        if (u.publicId.toUpperCase() === upper || u.username.toLowerCase() === handle) {
          return u;
        }
      }
      return null;
    },
    async sendFriendRequest(requesterId, addresseeId) {
      if (requesterId === addresseeId) {
        throw new AppError(400, 'CANNOT_ADD_SELF', 'Cannot add yourself');
      }
      const existing = friendships.find(
        (f) =>
          (f.requesterId === requesterId && f.addresseeId === addresseeId) ||
          (f.requesterId === addresseeId && f.addresseeId === requesterId),
      );
      if (existing) {
        if (existing.status === 'accepted') {
          throw new AppError(409, 'ALREADY_FRIENDS', 'Already friends');
        }
        if (existing.requesterId === addresseeId) {
          existing.status = 'accepted';
          existing.respondedAt = new Date();
        }
        return existing;
      }
      const created: FriendshipRecord = {
        id: globalThis.crypto.randomUUID(),
        requesterId,
        addresseeId,
        status: 'pending',
        createdAt: new Date(),
        respondedAt: null,
      };
      friendships.push(created);
      return created;
    },
    async respondFriendRequest(addresseeId, requesterId, accept) {
      const existing = friendships.find(
        (f) =>
          f.requesterId === requesterId &&
          f.addresseeId === addresseeId &&
          f.status === 'pending',
      );
      if (!existing) {
        throw new AppError(404, 'FRIEND_REQUEST_NOT_FOUND', 'Pending friend request not found');
      }
      existing.status = accept ? 'accepted' : 'declined';
      existing.respondedAt = new Date();
      return existing;
    },
    async listUserFriends(userId) {
      const result: Array<{
        user: UserRecord;
        status: 'accepted' | 'incoming_pending' | 'outgoing_pending';
      }> = [];
      for (const f of friendships) {
        if (f.status === 'declined' || f.status === 'blocked') continue;
        if (f.requesterId !== userId && f.addresseeId !== userId) continue;
        const otherId = f.requesterId === userId ? f.addresseeId : f.requesterId;
        const otherUser = users.get(otherId);
        if (!otherUser) continue;
        result.push({
          user: otherUser,
          status:
            f.status === 'accepted'
              ? 'accepted'
              : f.addresseeId === userId
                ? 'incoming_pending'
                : 'outgoing_pending',
        });
      }
      return result;
    },
    async getRelationshipSummary(currentUserId, targetUserId) {
      const targetUser = users.get(targetUserId);
      if (!targetUser) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
      }
      const myFriends = await this.listUserFriends(currentUserId);
      const relation = myFriends.find((f) => f.user.id === targetUserId);
      const myGroups = await this.listUserGroups(currentUserId);
      const targetGroupIds = new Set(
        (await this.listUserGroups(targetUserId)).map((g) => g.id),
      );
      const mutualGroups = myGroups.filter((g) => targetGroupIds.has(g.id));
      const sharedExpenses: ExpenseRecord[] = [];
      let netWithTargetMinor = 0;

      for (const grp of mutualGroups) {
        const grpExpenses = await this.listGroupExpenses(grp.id);
        const grpSettlements = await this.listGroupSettlements(grp.id);
        for (const exp of grpExpenses) {
          const involvesMe =
            exp.paidByUserId === currentUserId ||
            exp.splits.some((s) => s.userId === currentUserId);
          const involvesTarget =
            exp.paidByUserId === targetUserId ||
            exp.splits.some((s) => s.userId === targetUserId);
          if (involvesMe && involvesTarget) sharedExpenses.push(exp);
        }
        const balances = calculateMemberBalances(grpExpenses, grpSettlements);
        for (const tr of simplifyDebts(balances)) {
          if (tr.fromUserId === targetUserId && tr.toUserId === currentUserId) {
            netWithTargetMinor += tr.amountMinor;
          } else if (tr.fromUserId === currentUserId && tr.toUserId === targetUserId) {
            netWithTargetMinor -= tr.amountMinor;
          }
        }
      }

      return {
        targetUser,
        friendshipStatus: relation?.status ?? 'none',
        sharedGroupCount: mutualGroups.length,
        sharedExpenseCount: sharedExpenses.length,
        sharedSpendTotalMinor: sharedExpenses.reduce((s, e) => s + e.amountMinor, 0),
        netWithTargetMinor,
        sharedGroups: mutualGroups.map((g) => ({
          id: g.id,
          name: g.name,
          type: g.type,
          currency: g.currency,
        })),
        sharedExpenses,
      };
    },
    async upsertUserLocation(userId, input) {
      locationShareModes.set(userId, input.shareMode);
      const rec: UserLocationRecord = {
        userId,
        latitude: input.latitude,
        longitude: input.longitude,
        placeLabel: input.placeLabel ?? null,
        city: input.city ?? null,
        shareMode: input.shareMode,
        activeGroupId: input.activeGroupId ?? null,
        expiresAt:
          input.shareMode === 'timed_1h'
            ? new Date(Date.now() + 3600_000)
            : input.shareMode === 'timed_8h'
              ? new Date(Date.now() + 8 * 3600_000)
              : null,
        updatedAt: new Date(),
      };
      locations.set(userId, rec);
      return rec;
    },
    async listFriendRadar(userId) {
      if (locationShareModes.get(userId) === 'ghost') return [];
      const friendsList = await this.listUserFriends(userId);
      const out: Array<{ user: UserRecord; location: UserLocationRecord }> = [];
      for (const item of friendsList) {
        if (item.status !== 'accepted') continue;
        const loc = locations.get(item.user.id);
        if (!loc || loc.shareMode === 'ghost') continue;
        out.push({ user: item.user, location: loc });
      }
      return out;
    },
    async listUserPlaces(userId) {
      return savedPlaces.filter((p) => p.userId === userId);
    },
    async createSavedPlace(userId, input) {
      const place: SavedPlaceRecord = {
        id: globalThis.crypto.randomUUID(),
        userId,
        title: input.title,
        city: input.city,
        country: input.country ?? 'Türkiye',
        neighborhood: input.neighborhood ?? null,
        category: input.category,
        latitude: input.latitude,
        longitude: input.longitude,
        sourcePlatform: input.sourcePlatform,
        sourceUrl: input.sourceUrl ?? null,
        aiSummary: input.aiSummary ?? null,
        estimatedCostMinor: input.estimatedCostMinor,
        currency: input.currency,
        createdAt: new Date(),
      };
      savedPlaces.unshift(place);
      return place;
    },
    async listGroupTripStops(groupId) {
      return tripStops.filter((s) => s.groupId === groupId);
    },
    async createGroupTripStop(groupId, userId, input) {
      const stop: TripStopRecord = {
        id: globalThis.crypto.randomUUID(),
        groupId,
        placeId: input.placeId ?? null,
        dayNumber: input.dayNumber,
        orderIndex: input.orderIndex ?? 0,
        timeLabel: input.timeLabel,
        title: input.title,
        category: input.category,
        latitude: input.latitude,
        longitude: input.longitude,
        estimatedCostMinor: input.estimatedCostMinor,
        linkedExpenseId: null,
        addedByUserId: userId,
        notes: input.notes ?? null,
        isCompleted: false,
        createdAt: new Date(),
      };
      tripStops.push(stop);
      return stop;
    },
    async convertTripStopToExpense(groupId, stopId, actorUserId) {
      const stop = tripStops.find((s) => s.groupId === groupId && s.id === stopId);
      if (!stop) {
        throw new AppError(404, 'STOP_NOT_FOUND', 'Trip stop not found');
      }
      if (stop.linkedExpenseId) {
        throw new AppError(409, 'STOP_ALREADY_EXPENSED', 'Trip stop already linked');
      }
      const group = groups.get(groupId)!;
      const activeMembers = members.filter(
        (m) => m.groupId === groupId && m.bannedAt === null,
      );
      const participantIds =
        activeMembers.length > 0 ? activeMembers.map((m) => m.userId) : [actorUserId];
      const amountMinor = stop.estimatedCostMinor > 0 ? stop.estimatedCostMinor : 50_000;
      const splits = splitEqually(amountMinor, participantIds);

      const expense = await this.createExpense({
        groupId,
        paidByUserId: actorUserId,
        createdByUserId: actorUserId,
        title: stop.title,
        note: stop.notes ?? undefined,
        amountMinor,
        currency: group.currency,
        splitMethod: 'equal',
        splits,
      });

      stop.linkedExpenseId = expense.id;
      stop.isCompleted = true;
      return { stop, expense };
    },
  };
}
