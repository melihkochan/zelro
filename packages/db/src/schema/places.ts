import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { placeCategoryEnum, socialSourceEnum } from './enums';
import { expenses } from './expenses';
import { groups } from './groups';
import { users } from './users';

export const savedPlaces = pgTable(
  'saved_places',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    city: text('city').notNull(),
    country: text('country').notNull().default('Türkiye'),
    neighborhood: text('neighborhood'),
    category: placeCategoryEnum('category').notNull().default('cafe'),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    sourcePlatform: socialSourceEnum('source_platform').notNull().default('manual'),
    sourceUrl: text('source_url'),
    aiSummary: text('ai_summary'),
    photoUrl: text('photo_url'),
    estimatedCostMinor: integer('estimated_cost_minor').notNull().default(0),
    currency: text('currency').notNull().default('TRY'),
    isPublicGuide: boolean('is_public_guide').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('saved_places_user_city_idx').on(table.userId, table.city)],
);

export const tripItineraryStops = pgTable(
  'trip_itinerary_stops',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    placeId: uuid('place_id').references(() => savedPlaces.id, {
      onDelete: 'set null',
    }),
    dayNumber: integer('day_number').notNull().default(1),
    orderIndex: integer('order_index').notNull().default(0),
    timeLabel: text('time_label').notNull().default('10:00'),
    title: text('title').notNull(),
    category: placeCategoryEnum('category').notNull().default('landmark'),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    estimatedCostMinor: integer('estimated_cost_minor').notNull().default(0),
    linkedExpenseId: uuid('linked_expense_id').references(() => expenses.id, {
      onDelete: 'set null',
    }),
    addedByUserId: uuid('added_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    notes: text('notes'),
    isCompleted: boolean('is_completed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('trip_stops_group_day_idx').on(table.groupId, table.dayNumber)],
);

export const cityGuides = pgTable('city_guides', {
  id: uuid('id').defaultRandom().primaryKey(),
  curatorUserId: uuid('curator_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  city: text('city').notNull(),
  description: text('description').notNull(),
  isPublic: boolean('is_public').notNull().default(true),
  likesCount: integer('likes_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const cityGuidePlaces = pgTable(
  'city_guide_places',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    guideId: uuid('guide_id')
      .notNull()
      .references(() => cityGuides.id, { onDelete: 'cascade' }),
    placeId: uuid('place_id')
      .notNull()
      .references(() => savedPlaces.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('city_guide_places_guide_idx').on(table.guideId, table.sortOrder)],
);
