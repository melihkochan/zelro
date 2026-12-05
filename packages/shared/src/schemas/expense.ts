import { z } from 'zod';
import { currencyCodeSchema } from '../finance/currencies';

export const SPLIT_METHODS = ['equal', 'exact', 'percentage'] as const;
export type SplitMethod = (typeof SPLIT_METHODS)[number];

export const splitMethodSchema = z.enum(SPLIT_METHODS);

export const createExpenseSchema = z.object({
  categoryId: z.string().uuid().optional(),
  paidByUserId: z.string().uuid(),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(80),
  note: z.string().trim().max(300).optional(),
  amountMinor: z.number().int().positive('Expense amount must be greater than zero'),
  currency: currencyCodeSchema,
  splitMethod: splitMethodSchema,
  participantIds: z.array(z.string().uuid()).min(1).optional(),
  exactSplits: z
    .array(
      z.object({
        userId: z.string().uuid(),
        amountMinor: z.number().int().nonnegative(),
      }),
    )
    .optional(),
  percentageSplits: z
    .array(
      z.object({
        userId: z.string().uuid(),
        percentageBps: z.number().int().min(0).max(10_000),
      }),
    )
    .optional(),
  occurredAt: z.string().datetime().optional(),
});

export const createSettlementSchema = z.object({
  fromUserId: z.string().uuid(),
  toUserId: z.string().uuid(),
  amountMinor: z.number().int().positive('Settlement amount must be greater than zero'),
  currency: currencyCodeSchema,
  note: z.string().trim().max(200).optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
