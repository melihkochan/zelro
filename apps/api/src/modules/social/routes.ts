import { locationShareModeSchema, sendFriendRequestSchema } from '@zelro/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import type { AppEnv } from '../../types/env';

const respondRequestSchema = z.object({
  accept: z.boolean(),
});

const updateLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  placeLabel: z.string().trim().max(80).optional(),
  city: z.string().trim().max(48).optional(),
  shareMode: locationShareModeSchema,
  activeGroupId: z.string().uuid().optional(),
});

export function createSocialRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.get('/me', async (c) => {
    const authUser = c.get('authUser')!;
    const user = await c.get('store').getUserById(authUser.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    return c.json({ user });
  });

  router.get('/friends', async (c) => {
    const authUser = c.get('authUser')!;
    const friends = await c.get('store').listUserFriends(authUser.userId);
    return c.json({ friends });
  });

  router.post('/requests', async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, sendFriendRequestSchema);
    const store = c.get('store');

    const target = await store.findUserByIdentifier(body.identifier);
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'No user matches that Zelro ID or username');
    }

    const friendship = await store.sendFriendRequest(authUser.userId, target.id);
    return c.json({ friendship, targetUser: target }, 201);
  });

  router.post('/requests/:userId/respond', async (c) => {
    const authUser = c.get('authUser')!;
    const requesterId = c.req.param('userId');
    const body = await parseJsonBody(c, respondRequestSchema);

    const friendship = await c
      .get('store')
      .respondFriendRequest(authUser.userId, requesterId, body.accept);

    return c.json({ friendship });
  });

  router.get('/users/:userId/relationship', async (c) => {
    const authUser = c.get('authUser')!;
    const targetUserId = c.req.param('userId');
    const summary = await c
      .get('store')
      .getRelationshipSummary(authUser.userId, targetUserId);
    return c.json({ summary });
  });

  router.put('/location', async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, updateLocationSchema);
    const location = await c.get('store').upsertUserLocation(authUser.userId, body);
    return c.json({ location });
  });

  router.get('/radar', async (c) => {
    const authUser = c.get('authUser')!;
    const radar = await c.get('store').listFriendRadar(authUser.userId);
    return c.json({ radar });
  });

  return router;
}
