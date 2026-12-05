import { createSettlementSchema } from '@zelro/shared';
import { Hono } from 'hono';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import { requireGroupMember } from '../../middleware/group-guard';
import type { AppEnv } from '../../types/env';

export function createSettlementRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.post('/:groupId/settlements', requireGroupMember(), async (c) => {
    const authUser = c.get('authUser')!;
    const groupId = c.req.param('groupId');
    const body = await parseJsonBody(c, createSettlementSchema);

    if (body.fromUserId === body.toUserId) {
      throw new AppError(400, 'INVALID_SETTLEMENT', 'Payer and receiver cannot be the same user');
    }

    const settlement = await c.get('store').createSettlement({
      groupId,
      actorUserId: authUser.userId,
      fromUserId: body.fromUserId,
      toUserId: body.toUserId,
      amountMinor: body.amountMinor,
      currency: body.currency,
      note: body.note,
    });

    return c.json({ settlement }, 201);
  });

  return router;
}
