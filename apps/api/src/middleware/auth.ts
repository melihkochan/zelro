import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import { verifyJwt } from '../lib/jwt';
import type { AppEnv } from '../types/env';

export function requireAuth(jwtSecretOverride?: string) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const secret = jwtSecretOverride ?? c.env?.JWT_SECRET;
    if (!secret) {
      throw new AppError(500, 'AUTH_MISCONFIGURED', 'JWT_SECRET is not configured');
    }

    const claims = await verifyJwt(token, secret);
    if (!claims) {
      throw new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired');
    }

    // Re-read authoritative plan tier from store when available so upgrades apply immediately.
    const store = c.get('store');
    let planTier = claims.planTier;
    try {
      planTier = await store.getUserPlanTier(claims.sub);
    } catch (err) {
      if (err instanceof AppError && err.code === 'DATABASE_NOT_CONFIGURED') {
        throw err;
      }
      throw err;
    }

    c.set('authUser', {
      userId: claims.sub,
      email: claims.email,
      planTier,
    });

    await next();
  });
}
