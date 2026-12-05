import { PLAN_LIMITS } from '@zelro/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import type { AppEnv } from '../../types/env';

const revenueCatWebhookSchema = z.object({
  event: z.object({
    app_user_id: z.string().uuid(),
    type: z.string().min(1),
    entitlement_ids: z.array(z.string()).optional(),
  }),
});

export function createBillingRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.get('/entitlements', auth, async (c) => {
    const authUser = c.get('authUser')!;
    const activeGroupCount = await c.get('store').countUserActiveGroups(authUser.userId);
    return c.json({
      planTier: authUser.planTier,
      limits: PLAN_LIMITS[authUser.planTier],
      usage: {
        activeGroupCount,
      },
    });
  });

  router.post('/webhooks/revenuecat', async (c) => {
    const expectedSecret = c.env?.REVENUECAT_WEBHOOK_SECRET;
    const providedAuth = c.req.header('Authorization');
    if (!expectedSecret || providedAuth !== `Bearer ${expectedSecret}`) {
      throw new AppError(401, 'INVALID_WEBHOOK_SECRET', 'Unauthorized webhook signature');
    }

    const payload = await parseJsonBody(c, revenueCatWebhookSchema);
    const hasPro =
      payload.event.type !== 'EXPIRATION' &&
      payload.event.type !== 'CANCELLATION' &&
      (payload.event.entitlement_ids?.includes('pro') ?? false);

    await c
      .get('store')
      .setUserPlanTier(
        payload.event.app_user_id,
        hasPro ? 'pro' : 'free',
        'revenuecat',
        payload.event.app_user_id,
      );

    return c.json({ received: true, planTier: hasPro ? 'pro' : 'free' });
  });

  return router;
}
