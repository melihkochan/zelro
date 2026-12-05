import { integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { ocrStatusEnum } from './enums';
import { expenses } from './expenses';
import { groups } from './groups';
import { users } from './users';

export const receipts = pgTable('receipts', {
  id: uuid('id').defaultRandom().primaryKey(),
  groupId: uuid('group_id')
    .notNull()
    .references(() => groups.id, { onDelete: 'cascade' }),
  expenseId: uuid('expense_id').references(() => expenses.id, {
    onDelete: 'set null',
  }),
  uploadedByUserId: uuid('uploaded_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  r2ObjectKey: text('r2_object_key').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  ocrStatus: ocrStatusEnum('ocr_status').notNull().default('pending'),
  ocrParsedJson: jsonb('ocr_parsed_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
