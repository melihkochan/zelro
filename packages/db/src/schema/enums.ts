import { pgEnum } from 'drizzle-orm/pg-core';

export const planTierEnum = pgEnum('plan_tier', ['free', 'pro']);

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active',
  'trialing',
  'past_due',
  'canceled',
  'expired',
]);

export const subscriptionProviderEnum = pgEnum('subscription_provider', [
  'revenuecat',
  'stripe',
  'manual',
]);

export const groupTypeEnum = pgEnum('group_type', [
  'home',
  'trip',
  'couple',
  'friends',
  'personal',
]);

export const memberRoleEnum = pgEnum('member_role', ['owner', 'admin', 'member']);

export const joinRequestStatusEnum = pgEnum('join_request_status', [
  'pending',
  'approved',
  'rejected',
]);

export const splitMethodEnum = pgEnum('split_method', [
  'equal',
  'exact',
  'percentage',
]);

export const auditActionEnum = pgEnum('audit_action', [
  'group.created',
  'group.updated',
  'group.invite_rotated',
  'member.joined',
  'member.requested_join',
  'member.approved',
  'member.rejected',
  'member.banned',
  'expense.created',
  'expense.updated',
  'expense.deleted',
  'settlement.recorded',
  'settlement.confirmed',
]);

export const recurrenceIntervalEnum = pgEnum('recurrence_interval', [
  'weekly',
  'biweekly',
  'monthly',
  'yearly',
]);

export const ocrStatusEnum = pgEnum('ocr_status', [
  'pending',
  'processing',
  'completed',
  'failed',
]);

export const friendshipStatusEnum = pgEnum('friendship_status', [
  'pending',
  'accepted',
  'declined',
  'blocked',
]);

export const locationShareModeEnum = pgEnum('location_share_mode', [
  'ghost',
  'trip_only',
  'timed_1h',
  'timed_8h',
  'always',
]);

export const placeCategoryEnum = pgEnum('place_category', [
  'cafe',
  'restaurant',
  'nature',
  'nightlife',
  'hotel',
  'landmark',
  'photo_spot',
]);

export const socialSourceEnum = pgEnum('social_source', [
  'instagram',
  'tiktok',
  'youtube',
  'maps',
  'manual',
]);
