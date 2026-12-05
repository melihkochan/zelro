import { checkGroupCreationEntitlement } from '@zelro/shared';
import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import type { AppEnv } from '../types/env';

/**
 * Server-side Free vs Pro quota guard for group creation.
 * Free tier allows 5 active groups; the 6th attempt returns HTTP 402 PLAN_LIMIT_REACHED.
 */
export const requireGroupCreationQuota = createMiddleware<AppEnv>(async (c, next) => {
  const authUser = c.get('authUser');
  if (!authUser) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  const store = c.get('store');
  const activeCount = await store.countUserActiveGroups(authUser.userId);
  const quota = checkGroupCreationEntitlement(authUser.planTier, activeCount);

  if (!quota.allowed) {
    throw new AppError(
      402,
      quota.code,
      `Free plan includes up to ${quota.limit} active groups. Upgrade to Zelro Pro for unlimited groups.`,
      {
        upgradeRequired: quota.upgradeRequired,
        limit: quota.limit,
        currentCount: quota.currentCount,
      },
    );
  }

  await next();
});
