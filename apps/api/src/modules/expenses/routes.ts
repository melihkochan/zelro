import {
  calculateMemberBalances,
  createExpenseSchema,
  simplifyDebts,
  splitByExactAmounts,
  splitByPercentages,
  splitEqually,
} from '@zelro/shared';
import { Hono } from 'hono';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import { requireGroupMember } from '../../middleware/group-guard';
import type { AppEnv } from '../../types/env';

export function createExpenseRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.get('/:groupId/expenses', requireGroupMember(), async (c) => {
    const groupId = c.req.param('groupId');
    const expenses = await c.get('store').listGroupExpenses(groupId);
    return c.json({ expenses });
  });

  router.post('/:groupId/expenses', requireGroupMember(), async (c) => {
    const authUser = c.get('authUser')!;
    const groupId = c.req.param('groupId');
    const body = await parseJsonBody(c, createExpenseSchema);

    let splits: Array<{ userId: string; amountMinor: number; percentageBps?: number }>;
    try {
      if (body.splitMethod === 'equal') {
        const participants = body.participantIds ?? [body.paidByUserId];
        splits = splitEqually(body.amountMinor, participants);
      } else if (body.splitMethod === 'percentage') {
        if (!body.percentageSplits || body.percentageSplits.length === 0) {
          throw new Error('percentageSplits is required for percentage splitMethod');
        }
        splits = splitByPercentages(body.amountMinor, body.percentageSplits);
      } else {
        if (!body.exactSplits || body.exactSplits.length === 0) {
          throw new Error('exactSplits is required for exact splitMethod');
        }
        splits = splitByExactAmounts(body.amountMinor, body.exactSplits);
      }
    } catch (err) {
      throw new AppError(
        400,
        'INVALID_SPLIT',
        err instanceof Error ? err.message : 'Invalid expense split configuration',
      );
    }

    const expense = await c.get('store').createExpense({
      groupId,
      categoryId: body.categoryId,
      paidByUserId: body.paidByUserId,
      createdByUserId: authUser.userId,
      title: body.title,
      note: body.note,
      amountMinor: body.amountMinor,
      currency: body.currency,
      splitMethod: body.splitMethod,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : undefined,
      splits,
    });

    return c.json({ expense }, 201);
  });

  router.get('/:groupId/balances', requireGroupMember(), async (c) => {
    const groupId = c.req.param('groupId');
    const store = c.get('store');
    const [expenses, settlements] = await Promise.all([
      store.listGroupExpenses(groupId),
      store.listGroupSettlements(groupId),
    ]);

    const balances = calculateMemberBalances(expenses, settlements);
    const simplifiedTransfers = simplifyDebts(balances);

    return c.json({ balances, simplifiedTransfers });
  });

  return router;
}
