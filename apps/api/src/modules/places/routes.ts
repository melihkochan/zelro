import {
  currencyCodeSchema,
  detectSocialSource,
  extractPlaceFromLinkSchema,
  placeCategorySchema,
  tripStopSchema,
} from '@zelro/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import { requireGroupMember } from '../../middleware/group-guard';
import type { AppEnv } from '../../types/env';

const extractPayloadSchema = extractPlaceFromLinkSchema.extend({
  title: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().min(2).max(48).optional(),
  neighborhood: z.string().trim().max(64).optional(),
  category: placeCategorySchema.optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  estimatedCostMinor: z.number().int().nonnegative().optional(),
  currency: currencyCodeSchema.optional(),
  groupId: z.string().uuid().optional(),
  dayNumber: z.number().int().min(1).max(30).optional(),
});

const createStopPayloadSchema = tripStopSchema.omit({ groupId: true });

export function createPlacesRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.get('/', async (c) => {
    const authUser = c.get('authUser')!;
    const places = await c.get('store').listUserPlaces(authUser.userId);
    return c.json({ places });
  });

  router.post('/extract', async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, extractPayloadSchema);
    const store = c.get('store');

    const sourcePlatform = detectSocialSource(body.url);
    const title =
      body.title ??
      (sourcePlatform === 'tiktok' ? 'Kadıköy Sahil Mekanı' : 'İstanbul Seçkin Durak');
    const city = body.city ?? 'İstanbul';
    const category = body.category ?? 'cafe';
    const latitude = body.latitude ?? 40.986;
    const longitude = body.longitude ?? 29.028;
    const estimatedCostMinor = body.estimatedCostMinor ?? 38_000;

    const place = await store.createSavedPlace(authUser.userId, {
      title,
      city,
      neighborhood: body.neighborhood ?? 'Merkez',
      category,
      latitude,
      longitude,
      sourcePlatform,
      sourceUrl: body.url,
      aiSummary:
        body.note ??
        `${sourcePlatform.toUpperCase()} bağlantısından AI ile çıkarılan mekan notu.`,
      estimatedCostMinor,
      currency: body.currency ?? 'TRY',
    });

    let createdStop = null;
    if (body.groupId) {
      const membership = await store.getGroupMembership(body.groupId, authUser.userId);
      if (!membership || membership.bannedAt) {
        throw new AppError(403, 'FORBIDDEN', 'You are not a member of the target trip group');
      }
      createdStop = await store.createGroupTripStop(body.groupId, authUser.userId, {
        placeId: place.id,
        dayNumber: body.dayNumber ?? 1,
        timeLabel: '15:30',
        title: place.title,
        category: place.category,
        latitude: place.latitude,
        longitude: place.longitude,
        estimatedCostMinor: place.estimatedCostMinor,
        notes: place.aiSummary ?? undefined,
      });
    }

    return c.json({ place, stop: createdStop }, 201);
  });

  return router;
}

export function createGroupTripRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.get('/:groupId/stops', requireGroupMember(), async (c) => {
    const groupId = c.req.param('groupId');
    const stops = await c.get('store').listGroupTripStops(groupId);
    return c.json({ stops });
  });

  router.post('/:groupId/stops', requireGroupMember(), async (c) => {
    const authUser = c.get('authUser')!;
    const groupId = c.req.param('groupId');
    const body = await parseJsonBody(c, createStopPayloadSchema);

    const stop = await c.get('store').createGroupTripStop(groupId, authUser.userId, {
      dayNumber: body.dayNumber,
      orderIndex: body.orderIndex,
      timeLabel: body.timeLabel,
      title: body.title,
      category: body.category,
      latitude: body.latitude,
      longitude: body.longitude,
      estimatedCostMinor: body.estimatedCostMinor,
      notes: body.notes,
    });

    return c.json({ stop }, 201);
  });

  router.post('/:groupId/stops/:stopId/convert-expense', requireGroupMember(), async (c) => {
    const authUser = c.get('authUser')!;
    const groupId = c.req.param('groupId');
    const stopId = c.req.param('stopId');

    const result = await c
      .get('store')
      .convertTripStopToExpense(groupId, stopId, authUser.userId);

    return c.json(result, 201);
  });

  return router;
}
