import {
  createGroupSchema,
  generateInviteCode,
  joinGroupSchema,
} from '@zelro/shared';
import { Hono } from 'hono';
import { AppError } from '../../lib/errors';
import { parseJsonBody } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth';
import { requireGroupCreationQuota } from '../../middleware/entitlement-guard';
import { requireGroupMember } from '../../middleware/group-guard';
import type { AppEnv } from '../../types/env';

export function createGroupRoutes(jwtSecretOverride?: string) {
  const router = new Hono<AppEnv>();
  const auth = requireAuth(jwtSecretOverride);

  router.use('*', auth);

  router.get('/', async (c) => {
    const authUser = c.get('authUser')!;
    const groups = await c.get('store').listUserGroups(authUser.userId);
    return c.json({ groups });
  });

  router.post('/', requireGroupCreationQuota, async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, createGroupSchema);
    const inviteCode = generateInviteCode();

    const group = await c.get('store').createGroup({
      ownerUserId: authUser.userId,
      name: body.name,
      description: body.description,
      type: body.type,
      currency: body.currency,
      inviteCode,
      approvalRequired: body.approvalRequired,
    });

    return c.json({ group }, 201);
  });

  router.post('/join', async (c) => {
    const authUser = c.get('authUser')!;
    const body = await parseJsonBody(c, joinGroupSchema);
    const store = c.get('store');

    const group = await store.getGroupByInviteCode(body.inviteCode);
    if (!group) {
      throw new AppError(404, 'INVITE_NOT_FOUND', 'No active group matches this invite code');
    }

    const existing = await store.getGroupMembership(group.id, authUser.userId);
    if (existing?.bannedAt) {
      throw new AppError(403, 'USER_BANNED', 'You cannot join this group');
    }
    if (existing) {
      return c.json({ status: 'already_member', group });
    }

    const result = await store.joinGroupDirectOrRequest({
      groupId: group.id,
      userId: authUser.userId,
      approvalRequired: group.approvalRequired,
      message: body.message,
    });

    return c.json({ ...result, groupId: group.id });
  });

  router.get('/:groupId', requireGroupMember(), async (c) => {
    const groupId = c.req.param('groupId');
    const membership = c.get('groupMembership')!;
    const group = await c.get('store').getGroupById(groupId);
    if (!group) {
      throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found');
    }
    return c.json({ group, role: membership.role });
  });

  router.post(
    '/:groupId/invite/rotate',
    requireGroupMember(['owner', 'admin']),
    async (c) => {
      const authUser = c.get('authUser')!;
      const groupId = c.req.param('groupId');
      const nextCode = generateInviteCode();
      const group = await c
        .get('store')
        .rotateGroupInviteCode(groupId, authUser.userId, nextCode);
      return c.json({ group });
    },
  );

  router.get('/:groupId/audit', requireGroupMember(), async (c) => {
    const groupId = c.req.param('groupId');
    const logs = await c.get('store').listGroupAuditLogs(groupId);
    return c.json({ logs });
  });

  return router;
}
