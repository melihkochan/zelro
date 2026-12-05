import {
  requestOtpSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from '@zelro/shared';
import { Hono } from 'hono';
import { AppError } from '../../lib/errors';
import { sha256Hex, signJwt } from '../../lib/jwt';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import type { AppEnv } from '../../types/env';

function generateSixDigitOtp(): string {
  const bytes = new Uint32Array(1);
  globalThis.crypto.getRandomValues(bytes);
  const code = 100_000 + (bytes[0]! % 900_000);
  return String(code);
}

export function createAuthRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.post('/request-otp', async (c) => {
    const body = await parseJsonBody(c, requestOtpSchema);
    const code = generateSixDigitOtp();
    const codeHash = await sha256Hex(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await c.get('store').createOtpCode(body.email, codeHash, expiresAt);

    // Phase 1 will hook Resend / Postmark email delivery here.
    const isDev = (c.env?.ENVIRONMENT ?? 'development') !== 'production';
    return c.json({
      sent: true,
      expiresAt: expiresAt.toISOString(),
      ...(isDev ? { devPreviewCode: code } : {}),
    });
  });

  router.post('/verify-otp', async (c) => {
    const body = await parseJsonBody(c, verifyOtpSchema);
    const codeHash = await sha256Hex(body.code);
    const store = c.get('store');

    const valid = await store.consumeOtpCode(body.email, codeHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_OTP', 'Verification code is invalid or expired');
    }

    const secret = jwtSecretOverride ?? c.env?.JWT_SECRET;
    if (!secret) {
      throw new AppError(500, 'AUTH_MISCONFIGURED', 'JWT_SECRET is not configured');
    }

    const user = await store.findOrCreateUserByEmail(body.email);
    const accessToken = await signJwt(
      {
        sub: user.id,
        email: user.email,
        planTier: user.planTier,
      },
      secret,
    );

    return c.json({
      accessToken,
      user,
    });
  });

  router.get('/me', auth, async (c) => {
    const authUser = c.get('authUser')!;
    const user = await c.get('store').getUserById(authUser.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');
    }
    return c.json({ user });
  });

  router.patch('/profile', auth, async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, updateProfileSchema);
    const user = await c.get('store').updateUserProfile(authUser.userId, body);
    return c.json({ user });
  });

  return router;
}
