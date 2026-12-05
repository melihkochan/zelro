import {
  and,
  asc,
  auditLogs,
  categories,
  createDb,
  desc,
  eq,
  expenses,
  expenseSplits,
  friendships,
  groupJoinRequests,
  groupMembers,
  groups,
  isNull,
  or,
  otpCodes,
  savedPlaces,
  settlements,
  subscriptions,
  tripItineraryStops,
  userLocations,
  users,
} from '@zelro/db';
import {
  calculateMemberBalances,
  generateZelroPublicId,
  simplifyDebts,
  splitEqually,
  type CurrencyCode,
  type FriendshipStatus,
  type GroupType,
  type LocationShareMode,
  type MemberRole,
  type PlaceCategory,
  type PlanTier,
  type SocialSourcePlatform,
  type SplitMethod,
} from '@zelro/shared';
import { AppError } from '../lib/errors';

export interface UserRecord {
  id: string;
  publicId: string;
  email: string;
  emailVerifiedAt: Date | null;
  firstName: string;
  lastName: string;
  username: string;
  avatarUrl: string | null;
  defaultCurrency: CurrencyCode;
  lastNameChangeAt: Date | null;
  planTier: PlanTier;
  createdAt: Date;
}

export interface GroupRecord {
  id: string;
  name: string;
  description: string | null;
  type: GroupType;
  currency: CurrencyCode;
  inviteCode: string;
  approvalRequired: boolean;
  createdByUserId: string;
  archivedAt: Date | null;
  createdAt: Date;
}

export interface GroupMemberRecord {
  id: string;
  groupId: string;
  userId: string;
  role: MemberRole;
  joinedAt: Date;
  bannedAt: Date | null;
}

export interface ExpenseRecord {
  id: string;
  groupId: string;
  categoryId: string | null;
  paidByUserId: string;
  createdByUserId: string;
  title: string;
  note: string | null;
  amountMinor: number;
  currency: CurrencyCode;
  splitMethod: SplitMethod;
  occurredAt: Date;
  splits: Array<{ userId: string; amountMinor: number; percentageBps?: number | null }>;
}

export interface SettlementRecord {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
  currency: CurrencyCode;
  note: string | null;
  settledAt: Date;
}

export interface AuditLogRecord {
  id: string;
  groupId: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  diffJson: Record<string, unknown> | null;
  createdAt: Date;
}

export interface FriendshipRecord {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendshipStatus;
  createdAt: Date;
  respondedAt: Date | null;
}

export interface UserLocationRecord {
  userId: string;
  latitude: number;
  longitude: number;
  placeLabel: string | null;
  city: string | null;
  shareMode: LocationShareMode;
  activeGroupId: string | null;
  expiresAt: Date | null;
  updatedAt: Date;
}

export interface SavedPlaceRecord {
  id: string;
  userId: string;
  title: string;
  city: string;
  country: string;
  neighborhood: string | null;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  sourcePlatform: SocialSourcePlatform;
  sourceUrl: string | null;
  aiSummary: string | null;
  estimatedCostMinor: number;
  currency: CurrencyCode;
  createdAt: Date;
}

export interface TripStopRecord {
  id: string;
  groupId: string;
  placeId: string | null;
  dayNumber: number;
  orderIndex: number;
  timeLabel: string;
  title: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  estimatedCostMinor: number;
  linkedExpenseId: string | null;
  addedByUserId: string;
  notes: string | null;
  isCompleted: boolean;
  createdAt: Date;
}

export interface RelationshipSummaryRecord {
  targetUser: UserRecord;
  friendshipStatus: 'accepted' | 'incoming_pending' | 'outgoing_pending' | 'none';
  sharedGroupCount: number;
  sharedExpenseCount: number;
  sharedSpendTotalMinor: number;
  netWithTargetMinor: number;
  sharedGroups: Array<{ id: string; name: string; type: GroupType; currency: CurrencyCode }>;
  sharedExpenses: ExpenseRecord[];
}

export interface ApiStore {
  createOtpCode(email: string, codeHash: string, expiresAt: Date): Promise<void>;
  consumeOtpCode(email: string, codeHash: string): Promise<boolean>;
  findOrCreateUserByEmail(email: string): Promise<UserRecord>;
  getUserById(userId: string): Promise<UserRecord | null>;
  updateUserProfile(
    userId: string,
    input: {
      firstName: string;
      lastName: string;
      username: string;
      defaultCurrency?: CurrencyCode;
    },
  ): Promise<UserRecord>;
  getUserPlanTier(userId: string): Promise<PlanTier>;
  setUserPlanTier(
    userId: string,
    planTier: PlanTier,
    provider: 'revenuecat' | 'stripe' | 'manual',
    externalCustomerId?: string,
  ): Promise<void>;
  countUserActiveGroups(userId: string): Promise<number>;
  listUserGroups(userId: string): Promise<Array<GroupRecord & { role: MemberRole }>>;
  createGroup(input: {
    ownerUserId: string;
    name: string;
    description?: string;
    type: GroupType;
    currency: CurrencyCode;
    inviteCode: string;
    approvalRequired: boolean;
  }): Promise<GroupRecord>;
  getGroupById(groupId: string): Promise<GroupRecord | null>;
  getGroupByInviteCode(inviteCode: string): Promise<GroupRecord | null>;
  getGroupMembership(groupId: string, userId: string): Promise<GroupMemberRecord | null>;
  joinGroupDirectOrRequest(input: {
    groupId: string;
    userId: string;
    approvalRequired: boolean;
    message?: string;
  }): Promise<{ status: 'joined' | 'pending_approval' }>;
  rotateGroupInviteCode(groupId: string, actorUserId: string, nextCode: string): Promise<GroupRecord>;
  listGroupAuditLogs(groupId: string): Promise<AuditLogRecord[]>;
  listGroupExpenses(groupId: string): Promise<ExpenseRecord[]>;
  createExpense(input: {
    groupId: string;
    categoryId?: string;
    paidByUserId: string;
    createdByUserId: string;
    title: string;
    note?: string;
    amountMinor: number;
    currency: CurrencyCode;
    splitMethod: SplitMethod;
    occurredAt?: Date;
    splits: Array<{ userId: string; amountMinor: number; percentageBps?: number }>;
  }): Promise<ExpenseRecord>;
  listGroupSettlements(groupId: string): Promise<SettlementRecord[]>;
  createSettlement(input: {
    groupId: string;
    actorUserId: string;
    fromUserId: string;
    toUserId: string;
    amountMinor: number;
    currency: CurrencyCode;
    note?: string;
  }): Promise<SettlementRecord>;

  // Social Graph & Relationship Profiles
  findUserByIdentifier(identifier: string): Promise<UserRecord | null>;
  sendFriendRequest(requesterId: string, addresseeId: string): Promise<FriendshipRecord>;
  respondFriendRequest(
    addresseeId: string,
    requesterId: string,
    accept: boolean,
  ): Promise<FriendshipRecord>;
  listUserFriends(
    userId: string,
  ): Promise<
    Array<{
      user: UserRecord;
      status: 'accepted' | 'incoming_pending' | 'outgoing_pending';
    }>
  >;
  getRelationshipSummary(
    currentUserId: string,
    targetUserId: string,
  ): Promise<RelationshipSummaryRecord>;

  // Privacy-First Radar & Locations
  upsertUserLocation(
    userId: string,
    input: {
      latitude: number;
      longitude: number;
      placeLabel?: string;
      city?: string;
      shareMode: LocationShareMode;
      activeGroupId?: string;
    },
  ): Promise<UserLocationRecord>;
  listFriendRadar(
    userId: string,
  ): Promise<Array<{ user: UserRecord; location: UserLocationRecord }>>;

  // Saved Places & Collaborative Trip Itinerary
  listUserPlaces(userId: string): Promise<SavedPlaceRecord[]>;
  createSavedPlace(
    userId: string,
    input: {
      title: string;
      city: string;
      country?: string;
      neighborhood?: string;
      category: PlaceCategory;
      latitude: number;
      longitude: number;
      sourcePlatform: SocialSourcePlatform;
      sourceUrl?: string;
      aiSummary?: string;
      estimatedCostMinor: number;
      currency: CurrencyCode;
    },
  ): Promise<SavedPlaceRecord>;
  listGroupTripStops(groupId: string): Promise<TripStopRecord[]>;
  createGroupTripStop(
    groupId: string,
    userId: string,
    input: {
      placeId?: string;
      dayNumber: number;
      orderIndex?: number;
      timeLabel: string;
      title: string;
      category: PlaceCategory;
      latitude: number;
      longitude: number;
      estimatedCostMinor: number;
      notes?: string;
    },
  ): Promise<TripStopRecord>;
  convertTripStopToExpense(
    groupId: string,
    stopId: string,
    actorUserId: string,
  ): Promise<{ stop: TripStopRecord; expense: ExpenseRecord }>;
}

const DEFAULT_GROUP_CATEGORIES: Record<
  GroupType,
  Array<{ name: string; icon: string; color: string }>
> = {
  home: [
    { name: 'Rent & Bills', icon: 'home', color: '#10B981' },
    { name: 'Groceries', icon: 'shopping-cart', color: '#3B82F6' },
    { name: 'Household', icon: 'sparkles', color: '#F59E0B' },
  ],
  trip: [
    { name: 'Transport', icon: 'plane', color: '#3B82F6' },
    { name: 'Stay', icon: 'bed', color: '#8B5CF6' },
    { name: 'Food & Drinks', icon: 'utensils', color: '#10B981' },
  ],
  couple: [
    { name: 'Dining', icon: 'utensils', color: '#F43F5E' },
    { name: 'Groceries', icon: 'shopping-bag', color: '#10B981' },
    { name: 'Date & Travel', icon: 'heart', color: '#F59E0B' },
  ],
  friends: [
    { name: 'Food & Coffee', icon: 'coffee', color: '#10B981' },
    { name: 'Activities', icon: 'ticket', color: '#3B82F6' },
    { name: 'Shared Rides', icon: 'car', color: '#F59E0B' },
  ],
  personal: [
    { name: 'Essentials', icon: 'wallet', color: '#10B981' },
    { name: 'Subscriptions', icon: 'repeat', color: '#F59E0B' },
    { name: 'Leisure', icon: 'sparkles', color: '#3B82F6' },
  ],
};

function generateFallbackUsername(email: string): string {
  const prefix = email
    .split('@')[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^[^a-z]+/, '')
    .slice(0, 14);
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix && prefix.length >= 3 ? prefix : 'member'}_${suffix}`;
}

export function createDrizzleStore(databaseUrl: string): ApiStore {
  const db = createDb(databaseUrl);

  return {
    async createOtpCode(email, codeHash, expiresAt) {
      await db.insert(otpCodes).values({ email, codeHash, expiresAt });
    },

    async consumeOtpCode(email, codeHash) {
      const now = new Date();
      const [row] = await db
        .select()
        .from(otpCodes)
        .where(
          and(
            eq(otpCodes.email, email),
            eq(otpCodes.codeHash, codeHash),
            isNull(otpCodes.consumedAt),
          ),
        )
        .orderBy(desc(otpCodes.createdAt))
        .limit(1);

      if (!row || row.expiresAt.getTime() < now.getTime()) {
        return false;
      }

      await db
        .update(otpCodes)
        .set({ consumedAt: now })
        .where(eq(otpCodes.id, row.id));
      return true;
    },

    async findOrCreateUserByEmail(email) {
      const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existing) {
        const planTier = await this.getUserPlanTier(existing.id);
        return {
          id: existing.id,
          publicId: existing.publicId,
          email: existing.email,
          emailVerifiedAt: existing.emailVerifiedAt,
          firstName: existing.firstName,
          lastName: existing.lastName,
          username: existing.username,
          avatarUrl: existing.avatarUrl,
          defaultCurrency: existing.defaultCurrency as CurrencyCode,
          lastNameChangeAt: existing.lastNameChangeAt,
          planTier,
          createdAt: existing.createdAt,
        };
      }

      const [created] = await db
        .insert(users)
        .values({
          publicId: generateZelroPublicId(),
          email,
          emailVerifiedAt: new Date(),
          firstName: 'Zelro',
          lastName: 'Member',
          username: generateFallbackUsername(email),
          defaultCurrency: 'TRY',
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'USER_CREATE_FAILED', 'Failed to create user account');
      }

      await db.insert(subscriptions).values({
        userId: created.id,
        planTier: 'free',
        status: 'active',
        provider: 'manual',
      });

      return {
        id: created.id,
        publicId: created.publicId,
        email: created.email,
        emailVerifiedAt: created.emailVerifiedAt,
        firstName: created.firstName,
        lastName: created.lastName,
        username: created.username,
        avatarUrl: created.avatarUrl,
        defaultCurrency: created.defaultCurrency as CurrencyCode,
        lastNameChangeAt: created.lastNameChangeAt,
        planTier: 'free',
        createdAt: created.createdAt,
      };
    },

    async getUserById(userId) {
      const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!row) return null;
      const planTier = await this.getUserPlanTier(row.id);
      return {
        id: row.id,
        publicId: row.publicId,
        email: row.email,
        emailVerifiedAt: row.emailVerifiedAt,
        firstName: row.firstName,
        lastName: row.lastName,
        username: row.username,
        avatarUrl: row.avatarUrl,
        defaultCurrency: row.defaultCurrency as CurrencyCode,
        lastNameChangeAt: row.lastNameChangeAt,
        planTier,
        createdAt: row.createdAt,
      };
    },

    async updateUserProfile(userId, input) {
      const existing = await this.getUserById(userId);
      if (!existing) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
      }

      const nameChanged =
        existing.firstName !== input.firstName || existing.lastName !== input.lastName;

      if (nameChanged && existing.lastNameChangeAt) {
        const hoursSinceLastChange =
          (Date.now() - existing.lastNameChangeAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastChange < 24 * 14) {
          throw new AppError(
            429,
            'NAME_CHANGE_COOLDOWN',
            'Display name can only be changed once every 14 days to prevent impersonation',
          );
        }
      }

      const [updated] = await db
        .update(users)
        .set({
          firstName: input.firstName,
          lastName: input.lastName,
          username: input.username,
          defaultCurrency: input.defaultCurrency ?? existing.defaultCurrency,
          lastNameChangeAt: nameChanged ? new Date() : existing.lastNameChangeAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      if (!updated) {
        throw new AppError(500, 'PROFILE_UPDATE_FAILED', 'Could not update profile');
      }

      return {
        id: updated.id,
        publicId: updated.publicId,
        email: updated.email,
        emailVerifiedAt: updated.emailVerifiedAt,
        firstName: updated.firstName,
        lastName: updated.lastName,
        username: updated.username,
        avatarUrl: updated.avatarUrl,
        defaultCurrency: updated.defaultCurrency as CurrencyCode,
        lastNameChangeAt: updated.lastNameChangeAt,
        planTier: existing.planTier,
        createdAt: updated.createdAt,
      };
    },

    async getUserPlanTier(userId) {
      const [sub] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId))
        .limit(1);
      if (!sub || (sub.status !== 'active' && sub.status !== 'trialing')) {
        return 'free';
      }
      return sub.planTier;
    },

    async setUserPlanTier(userId, planTier, provider, externalCustomerId) {
      await db
        .insert(subscriptions)
        .values({
          userId,
          planTier,
          status: 'active',
          provider,
          externalCustomerId,
        })
        .onConflictDoUpdate({
          target: subscriptions.userId,
          set: {
            planTier,
            status: 'active',
            provider,
            externalCustomerId,
            updatedAt: new Date(),
          },
        });
    },

    async countUserActiveGroups(userId) {
      const rows = await db
        .select({ groupId: groups.id })
        .from(groupMembers)
        .innerJoin(groups, eq(groupMembers.groupId, groups.id))
        .where(
          and(
            eq(groupMembers.userId, userId),
            isNull(groupMembers.bannedAt),
            isNull(groups.archivedAt),
          ),
        );
      return rows.length;
    },

    async listUserGroups(userId) {
      const rows = await db
        .select({
          group: groups,
          role: groupMembers.role,
        })
        .from(groupMembers)
        .innerJoin(groups, eq(groupMembers.groupId, groups.id))
        .where(
          and(
            eq(groupMembers.userId, userId),
            isNull(groupMembers.bannedAt),
            isNull(groups.archivedAt),
          ),
        )
        .orderBy(desc(groups.createdAt));

      return rows.map((row) => ({
        id: row.group.id,
        name: row.group.name,
        description: row.group.description,
        type: row.group.type,
        currency: row.group.currency as CurrencyCode,
        inviteCode: row.group.inviteCode,
        approvalRequired: row.group.approvalRequired,
        createdByUserId: row.group.createdByUserId,
        archivedAt: row.group.archivedAt,
        createdAt: row.group.createdAt,
        role: row.role,
      }));
    },

    async createGroup(input) {
      const [created] = await db
        .insert(groups)
        .values({
          name: input.name,
          description: input.description ?? null,
          type: input.type,
          currency: input.currency,
          inviteCode: input.inviteCode,
          approvalRequired: input.approvalRequired,
          createdByUserId: input.ownerUserId,
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'GROUP_CREATE_FAILED', 'Failed to create group');
      }

      await db.insert(groupMembers).values({
        groupId: created.id,
        userId: input.ownerUserId,
        role: 'owner',
      });

      const defaults = DEFAULT_GROUP_CATEGORIES[input.type];
      await db.insert(categories).values(
        defaults.map((cat, idx) => ({
          groupId: created.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          sortOrder: idx,
        })),
      );

      await db.insert(auditLogs).values({
        groupId: created.id,
        actorUserId: input.ownerUserId,
        action: 'group.created',
        entityType: 'group',
        entityId: created.id,
        diffJson: { name: created.name, type: created.type },
      });

      return {
        id: created.id,
        name: created.name,
        description: created.description,
        type: created.type,
        currency: created.currency as CurrencyCode,
        inviteCode: created.inviteCode,
        approvalRequired: created.approvalRequired,
        createdByUserId: created.createdByUserId,
        archivedAt: created.archivedAt,
        createdAt: created.createdAt,
      };
    },

    async getGroupById(groupId) {
      const [row] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
      if (!row) return null;
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        type: row.type,
        currency: row.currency as CurrencyCode,
        inviteCode: row.inviteCode,
        approvalRequired: row.approvalRequired,
        createdByUserId: row.createdByUserId,
        archivedAt: row.archivedAt,
        createdAt: row.createdAt,
      };
    },

    async getGroupByInviteCode(inviteCode) {
      const [row] = await db
        .select()
        .from(groups)
        .where(and(eq(groups.inviteCode, inviteCode), isNull(groups.archivedAt)))
        .limit(1);
      if (!row) return null;
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        type: row.type,
        currency: row.currency as CurrencyCode,
        inviteCode: row.inviteCode,
        approvalRequired: row.approvalRequired,
        createdByUserId: row.createdByUserId,
        archivedAt: row.archivedAt,
        createdAt: row.createdAt,
      };
    },

    async getGroupMembership(groupId, userId) {
      const [row] = await db
        .select()
        .from(groupMembers)
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)))
        .limit(1);
      if (!row) return null;
      return {
        id: row.id,
        groupId: row.groupId,
        userId: row.userId,
        role: row.role,
        joinedAt: row.joinedAt,
        bannedAt: row.bannedAt,
      };
    },

    async joinGroupDirectOrRequest(input) {
      if (input.approvalRequired) {
        await db
          .insert(groupJoinRequests)
          .values({
            groupId: input.groupId,
            userId: input.userId,
            status: 'pending',
            message: input.message ?? null,
          })
          .onConflictDoNothing();

        await db.insert(auditLogs).values({
          groupId: input.groupId,
          actorUserId: input.userId,
          action: 'member.requested_join',
          entityType: 'group_join_request',
          entityId: input.userId,
          diffJson: { message: input.message ?? null },
        });

        return { status: 'pending_approval' };
      }

      await db
        .insert(groupMembers)
        .values({
          groupId: input.groupId,
          userId: input.userId,
          role: 'member',
        })
        .onConflictDoNothing();

      await db.insert(auditLogs).values({
        groupId: input.groupId,
        actorUserId: input.userId,
        action: 'member.joined',
        entityType: 'group_member',
        entityId: input.userId,
        diffJson: null,
      });

      return { status: 'joined' };
    },

    async rotateGroupInviteCode(groupId, actorUserId, nextCode) {
      const [updated] = await db
        .update(groups)
        .set({ inviteCode: nextCode, updatedAt: new Date() })
        .where(eq(groups.id, groupId))
        .returning();

      if (!updated) {
        throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found');
      }

      await db.insert(auditLogs).values({
        groupId,
        actorUserId,
        action: 'group.invite_rotated',
        entityType: 'group',
        entityId: groupId,
        diffJson: { inviteCode: nextCode },
      });

      return {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        type: updated.type,
        currency: updated.currency as CurrencyCode,
        inviteCode: updated.inviteCode,
        approvalRequired: updated.approvalRequired,
        createdByUserId: updated.createdByUserId,
        archivedAt: updated.archivedAt,
        createdAt: updated.createdAt,
      };
    },

    async listGroupAuditLogs(groupId) {
      const rows = await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.groupId, groupId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(100);

      return rows.map((row) => ({
        id: row.id,
        groupId: row.groupId,
        actorUserId: row.actorUserId,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        diffJson: row.diffJson ?? null,
        createdAt: row.createdAt,
      }));
    },

    async listGroupExpenses(groupId) {
      const expenseRows = await db
        .select()
        .from(expenses)
        .where(and(eq(expenses.groupId, groupId), isNull(expenses.deletedAt)))
        .orderBy(desc(expenses.occurredAt));

      const results: ExpenseRecord[] = [];
      for (const exp of expenseRows) {
        const splitRows = await db
          .select()
          .from(expenseSplits)
          .where(eq(expenseSplits.expenseId, exp.id));

        results.push({
          id: exp.id,
          groupId: exp.groupId,
          categoryId: exp.categoryId,
          paidByUserId: exp.paidByUserId,
          createdByUserId: exp.createdByUserId,
          title: exp.title,
          note: exp.note,
          amountMinor: exp.amountMinor,
          currency: exp.currency as CurrencyCode,
          splitMethod: exp.splitMethod,
          occurredAt: exp.occurredAt,
          splits: splitRows.map((s) => ({
            userId: s.userId,
            amountMinor: s.amountMinor,
            percentageBps: s.percentageBps,
          })),
        });
      }
      return results;
    },

    async createExpense(input) {
      const [created] = await db
        .insert(expenses)
        .values({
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
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'EXPENSE_CREATE_FAILED', 'Failed to create expense');
      }

      await db.insert(expenseSplits).values(
        input.splits.map((s) => ({
          expenseId: created.id,
          userId: s.userId,
          amountMinor: s.amountMinor,
          percentageBps: s.percentageBps ?? null,
        })),
      );

      await db.insert(auditLogs).values({
        groupId: input.groupId,
        actorUserId: input.createdByUserId,
        action: 'expense.created',
        entityType: 'expense',
        entityId: created.id,
        diffJson: {
          title: created.title,
          amountMinor: created.amountMinor,
          currency: created.currency,
        },
      });

      return {
        id: created.id,
        groupId: created.groupId,
        categoryId: created.categoryId,
        paidByUserId: created.paidByUserId,
        createdByUserId: created.createdByUserId,
        title: created.title,
        note: created.note,
        amountMinor: created.amountMinor,
        currency: created.currency as CurrencyCode,
        splitMethod: created.splitMethod,
        occurredAt: created.occurredAt,
        splits: input.splits,
      };
    },

    async listGroupSettlements(groupId) {
      const rows = await db
        .select()
        .from(settlements)
        .where(eq(settlements.groupId, groupId))
        .orderBy(desc(settlements.settledAt));

      return rows.map((row) => ({
        id: row.id,
        groupId: row.groupId,
        fromUserId: row.fromUserId,
        toUserId: row.toUserId,
        amountMinor: row.amountMinor,
        currency: row.currency as CurrencyCode,
        note: row.note,
        settledAt: row.settledAt,
      }));
    },

    async createSettlement(input) {
      const [created] = await db
        .insert(settlements)
        .values({
          groupId: input.groupId,
          fromUserId: input.fromUserId,
          toUserId: input.toUserId,
          amountMinor: input.amountMinor,
          currency: input.currency,
          note: input.note ?? null,
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'SETTLEMENT_CREATE_FAILED', 'Failed to record settlement');
      }

      await db.insert(auditLogs).values({
        groupId: input.groupId,
        actorUserId: input.actorUserId,
        action: 'settlement.recorded',
        entityType: 'settlement',
        entityId: created.id,
        diffJson: {
          fromUserId: created.fromUserId,
          toUserId: created.toUserId,
          amountMinor: created.amountMinor,
          currency: created.currency,
        },
      });

      return {
        id: created.id,
        groupId: created.groupId,
        fromUserId: created.fromUserId,
        toUserId: created.toUserId,
        amountMinor: created.amountMinor,
        currency: created.currency as CurrencyCode,
        note: created.note,
        settledAt: created.settledAt,
      };
    },

    async findUserByIdentifier(identifier) {
      const clean = identifier.trim();
      const upperPublicId = clean.toUpperCase();
      const cleanUsername = clean.replace(/^@/, '').toLowerCase();

      const [row] = await db
        .select()
        .from(users)
        .where(
          or(eq(users.publicId, upperPublicId), eq(users.username, cleanUsername)),
        )
        .limit(1);

      if (!row) return null;
      return this.getUserById(row.id);
    },

    async sendFriendRequest(requesterId, addresseeId) {
      if (requesterId === addresseeId) {
        throw new AppError(400, 'CANNOT_ADD_SELF', 'Cannot send friend request to yourself');
      }

      const [existing] = await db
        .select()
        .from(friendships)
        .where(
          or(
            and(
              eq(friendships.requesterId, requesterId),
              eq(friendships.addresseeId, addresseeId),
            ),
            and(
              eq(friendships.requesterId, addresseeId),
              eq(friendships.addresseeId, requesterId),
            ),
          ),
        )
        .limit(1);

      if (existing) {
        if (existing.status === 'accepted') {
          throw new AppError(409, 'ALREADY_FRIENDS', 'You are already friends');
        }
        const [updated] = await db
          .update(friendships)
          .set({
            status: existing.requesterId === addresseeId ? 'accepted' : 'pending',
            respondedAt: existing.requesterId === addresseeId ? new Date() : null,
          })
          .where(eq(friendships.id, existing.id))
          .returning();
        return updated!;
      }

      const [created] = await db
        .insert(friendships)
        .values({
          requesterId,
          addresseeId,
          status: 'pending',
        })
        .returning();

      return created!;
    },

    async respondFriendRequest(addresseeId, requesterId, accept) {
      const [existing] = await db
        .select()
        .from(friendships)
        .where(
          and(
            eq(friendships.requesterId, requesterId),
            eq(friendships.addresseeId, addresseeId),
            eq(friendships.status, 'pending'),
          ),
        )
        .limit(1);

      if (!existing) {
        throw new AppError(404, 'FRIEND_REQUEST_NOT_FOUND', 'Pending friend request not found');
      }

      const [updated] = await db
        .update(friendships)
        .set({
          status: accept ? 'accepted' : 'declined',
          respondedAt: new Date(),
        })
        .where(eq(friendships.id, existing.id))
        .returning();

      return updated!;
    },

    async listUserFriends(userId) {
      const rows = await db
        .select()
        .from(friendships)
        .where(
          or(
            eq(friendships.requesterId, userId),
            eq(friendships.addresseeId, userId),
          ),
        );

      const results: Array<{
        user: UserRecord;
        status: 'accepted' | 'incoming_pending' | 'outgoing_pending';
      }> = [];

      for (const row of rows) {
        if (row.status === 'declined' || row.status === 'blocked') continue;
        const otherId = row.requesterId === userId ? row.addresseeId : row.requesterId;
        const otherUser = await this.getUserById(otherId);
        if (!otherUser) continue;

        const status =
          row.status === 'accepted'
            ? 'accepted'
            : row.addresseeId === userId
              ? 'incoming_pending'
              : 'outgoing_pending';
        results.push({ user: otherUser, status });
      }
      return results;
    },

    async getRelationshipSummary(currentUserId, targetUserId) {
      const targetUser = await this.getUserById(targetUserId);
      if (!targetUser) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
      }

      const myFriends = await this.listUserFriends(currentUserId);
      const relation = myFriends.find((f) => f.user.id === targetUserId);

      const myGroups = await this.listUserGroups(currentUserId);
      const targetGroups = await this.listUserGroups(targetUserId);
      const targetGroupIds = new Set(targetGroups.map((g) => g.id));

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
          if (involvesMe && involvesTarget) {
            sharedExpenses.push(exp);
          }
        }

        const balances = calculateMemberBalances(grpExpenses, grpSettlements);
        const transfers = simplifyDebts(balances);
        for (const tr of transfers) {
          if (tr.fromUserId === targetUserId && tr.toUserId === currentUserId) {
            netWithTargetMinor += tr.amountMinor;
          } else if (tr.fromUserId === currentUserId && tr.toUserId === targetUserId) {
            netWithTargetMinor -= tr.amountMinor;
          }
        }
      }

      const sharedSpendTotalMinor = sharedExpenses.reduce(
        (sum, exp) => sum + exp.amountMinor,
        0,
      );

      return {
        targetUser,
        friendshipStatus: relation?.status ?? 'none',
        sharedGroupCount: mutualGroups.length,
        sharedExpenseCount: sharedExpenses.length,
        sharedSpendTotalMinor,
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
      const expiresAt =
        input.shareMode === 'timed_1h'
          ? new Date(Date.now() + 60 * 60 * 1000)
          : input.shareMode === 'timed_8h'
            ? new Date(Date.now() + 8 * 60 * 60 * 1000)
            : null;

      await db
        .update(users)
        .set({ locationShareMode: input.shareMode, updatedAt: new Date() })
        .where(eq(users.id, userId));

      const [existing] = await db
        .select()
        .from(userLocations)
        .where(eq(userLocations.userId, userId))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(userLocations)
          .set({
            latitude: input.latitude,
            longitude: input.longitude,
            placeLabel: input.placeLabel ?? existing.placeLabel,
            city: input.city ?? existing.city,
            shareMode: input.shareMode,
            activeGroupId: input.activeGroupId ?? null,
            expiresAt,
            updatedAt: new Date(),
          })
          .where(eq(userLocations.userId, userId))
          .returning();
        return updated!;
      }

      const [created] = await db
        .insert(userLocations)
        .values({
          userId,
          latitude: input.latitude,
          longitude: input.longitude,
          placeLabel: input.placeLabel ?? null,
          city: input.city ?? null,
          shareMode: input.shareMode,
          activeGroupId: input.activeGroupId ?? null,
          expiresAt,
        })
        .returning();
      return created!;
    },

    async listFriendRadar(userId) {
      const [me] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!me || me.locationShareMode === 'ghost') {
        return [];
      }

      const myFriends = await this.listUserFriends(userId);
      const acceptedFriends = myFriends.filter((f) => f.status === 'accepted');
      const nowMs = Date.now();
      const radar: Array<{ user: UserRecord; location: UserLocationRecord }> = [];

      for (const friend of acceptedFriends) {
        const [loc] = await db
          .select()
          .from(userLocations)
          .where(eq(userLocations.userId, friend.user.id))
          .limit(1);

        if (!loc || loc.shareMode === 'ghost') continue;
        if (loc.expiresAt && loc.expiresAt.getTime() < nowMs) continue;

        radar.push({ user: friend.user, location: loc });
      }
      return radar;
    },

    async listUserPlaces(userId) {
      const rows = await db
        .select()
        .from(savedPlaces)
        .where(eq(savedPlaces.userId, userId))
        .orderBy(desc(savedPlaces.createdAt));

      return rows.map((row) => ({
        ...row,
        currency: row.currency as CurrencyCode,
      }));
    },

    async createSavedPlace(userId, input) {
      const [created] = await db
        .insert(savedPlaces)
        .values({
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
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'PLACE_CREATE_FAILED', 'Could not save place');
      }
      return {
        ...created,
        currency: created.currency as CurrencyCode,
      };
    },

    async listGroupTripStops(groupId) {
      return db
        .select()
        .from(tripItineraryStops)
        .where(eq(tripItineraryStops.groupId, groupId))
        .orderBy(asc(tripItineraryStops.dayNumber), asc(tripItineraryStops.orderIndex));
    },

    async createGroupTripStop(groupId, userId, input) {
      const [created] = await db
        .insert(tripItineraryStops)
        .values({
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
          addedByUserId: userId,
          notes: input.notes ?? null,
        })
        .returning();

      if (!created) {
        throw new AppError(500, 'STOP_CREATE_FAILED', 'Could not create trip stop');
      }
      return created;
    },

    async convertTripStopToExpense(groupId, stopId, actorUserId) {
      const [stop] = await db
        .select()
        .from(tripItineraryStops)
        .where(
          and(
            eq(tripItineraryStops.id, stopId),
            eq(tripItineraryStops.groupId, groupId),
          ),
        )
        .limit(1);

      if (!stop) {
        throw new AppError(404, 'STOP_NOT_FOUND', 'Trip itinerary stop not found');
      }
      if (stop.linkedExpenseId) {
        throw new AppError(409, 'STOP_ALREADY_EXPENSED', 'Trip stop is already linked to an expense');
      }

      const group = await this.getGroupById(groupId);
      if (!group) {
        throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found');
      }

      const memberRows = await db
        .select()
        .from(groupMembers)
        .where(and(eq(groupMembers.groupId, groupId), isNull(groupMembers.bannedAt)));

      const participantIds =
        memberRows.length > 0 ? memberRows.map((m) => m.userId) : [actorUserId];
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

      const [updatedStop] = await db
        .update(tripItineraryStops)
        .set({ linkedExpenseId: expense.id, isCompleted: true })
        .where(eq(tripItineraryStops.id, stop.id))
        .returning();

      return { stop: updatedStop!, expense };
    },
  };
}
