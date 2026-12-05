import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import {
  planTierEnum,
  subscriptionProviderEnum,
  subscriptionStatusEnum,
} from './enums';
import { users } from './users';

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  planTier: planTierEnum('plan_tier').notNull().default('free'),
  status: subscriptionStatusEnum('status').notNull().default('active'),
  provider: subscriptionProviderEnum('provider').notNull().default('manual'),
  externalCustomerId: text('external_customer_id'),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
