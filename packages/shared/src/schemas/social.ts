import { z } from 'zod';

export const LOCATION_SHARE_MODES = [
  'ghost',
  'trip_only',
  'timed_1h',
  'timed_8h',
  'always',
] as const;
export type LocationShareMode = (typeof LOCATION_SHARE_MODES)[number];

export const FRIENDSHIP_STATUSES = [
  'pending',
  'accepted',
  'declined',
  'blocked',
] as const;
export type FriendshipStatus = (typeof FRIENDSHIP_STATUSES)[number];

export const locationShareModeSchema = z.enum(LOCATION_SHARE_MODES);
export const friendshipStatusSchema = z.enum(FRIENDSHIP_STATUSES);

// Excludes visually ambiguous characters: 0, O, 1, I
const PUBLIC_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ZELRO_PUBLIC_ID_REGEX = /^ZLR#[A-Z0-9]{4,6}$/;

export const zelroPublicIdSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(ZELRO_PUBLIC_ID_REGEX, 'Geçerli Zelro ID formatı: ZLR#4829');

/**
 * Generates an unambiguous public user handle ID (e.g. ZLR#4K9P) via Web Crypto CSPRNG.
 */
export function generateZelroPublicId(): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]!;
    suffix += PUBLIC_ID_ALPHABET[byte % PUBLIC_ID_ALPHABET.length]!;
  }
  return `ZLR#${suffix}`;
}

export const sendFriendRequestSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Kullanıcı adı veya Zelro ID en az 3 karakter olmalı')
    .max(40),
});

export type SendFriendRequestInput = z.infer<typeof sendFriendRequestSchema>;
