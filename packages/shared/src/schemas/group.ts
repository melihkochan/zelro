import { z } from 'zod';
import { currencyCodeSchema } from '../finance/currencies';

export const GROUP_TYPES = ['home', 'trip', 'couple', 'friends', 'personal'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

export const MEMBER_ROLES = ['owner', 'admin', 'member'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const groupTypeSchema = z.enum(GROUP_TYPES);
export const memberRoleSchema = z.enum(MEMBER_ROLES);

// Excludes visually ambiguous characters: 0, O, 1, I
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_REGEX = /^ZLR-[A-HJ-NP-Z2-9]{6}$/;

export const inviteCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(INVITE_CODE_REGEX, 'Invite code must follow ZLR-XXXXXX format');

/**
 * Generates an unambiguous invite code (e.g. ZLR-8K4P9Q) using Web Crypto CSPRNG.
 */
export function generateInviteCode(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]!;
    suffix += INVITE_ALPHABET[byte % INVITE_ALPHABET.length]!;
  }
  return `ZLR-${suffix}`;
}

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters').max(60),
  description: z.string().trim().max(240).optional(),
  type: groupTypeSchema.default('friends'),
  currency: currencyCodeSchema.default('TRY'),
  approvalRequired: z.boolean().default(true),
});

export const joinGroupSchema = z.object({
  inviteCode: inviteCodeSchema,
  message: z.string().trim().max(160).optional(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(32),
  icon: z.string().trim().min(1).max(32),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code'),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type JoinGroupInput = z.infer<typeof joinGroupSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
