import { z } from 'zod';
import { currencyCodeSchema } from '../finance/currencies';

/**
 * Common disposable/temporary email domains blocked to prevent troll/spam accounts.
 */
export const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  'temp-mail.org',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'throwawaymail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'maildrop.cc',
  'dispostable.com',
  'fakeinbox.com',
  'mintemail.com',
  'mohmal.com',
]);

export const RESERVED_USERNAMES = new Set<string>([
  'admin',
  'administrator',
  'zelro',
  'support',
  'root',
  'system',
  'help',
  'billing',
  'official',
  'staff',
  'mod',
  'moderator',
  'security',
  'api',
]);

// Allows Unicode letters, single spaces, hyphens, and apostrophes (rejects digits, emojis, zero-width & control chars)
const NAME_REGEX = /^[\p{L}](?:[\p{L}\s'-]*[\p{L}])?$/u;
const USERNAME_REGEX = /^[a-z][a-z0-9_.]{2,23}$/;

export function isDisposableEmail(email: string): boolean {
  const atIndex = email.lastIndexOf('@');
  if (atIndex === -1) return false;
  const domain = email.slice(atIndex + 1).trim().toLowerCase();
  return DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

export function normalizeHumanName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Valid email address is required')
  .max(254)
  .refine((value) => !isDisposableEmail(value), {
    message: 'Disposable email addresses are not permitted',
  });

export const firstNameSchema = z
  .string()
  .transform(normalizeHumanName)
  .pipe(
    z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .max(40, 'First name must be at most 40 characters')
      .regex(NAME_REGEX, 'First name may only contain letters, spaces, hyphens, or apostrophes'),
  );

export const lastNameSchema = z
  .string()
  .transform(normalizeHumanName)
  .pipe(
    z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .max(40, 'Last name must be at most 40 characters')
      .regex(NAME_REGEX, 'Last name may only contain letters, spaces, hyphens, or apostrophes'),
  );

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    USERNAME_REGEX,
    'Username must be 3-24 lowercase characters starting with a letter (a-z, 0-9, _, .)',
  )
  .refine((val) => !val.includes('..') && !val.includes('__') && !val.endsWith('.') && !val.endsWith('_'), {
    message: 'Username cannot contain consecutive or trailing separators',
  })
  .refine((val) => !RESERVED_USERNAMES.has(val), {
    message: 'This username is reserved',
  });

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Verification code must be 6 digits');

export const requestOtpSchema = z.object({
  email: emailSchema,
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
});

export const updateProfileSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
  username: usernameSchema,
  defaultCurrency: currencyCodeSchema.optional(),
});

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
