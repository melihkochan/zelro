import type { MemberRole } from '@zelro/shared';
import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import type { AppEnv } from '../types/env';

/**
 * Enforces strict workspace isolation: only active, non-banned members of `groupId`
 * with an allowed role may access or mutate group data.
 */
export function requireGroupMember(allowedRoles?: readonly MemberRole[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const authUser = c.get('authUser');
    if (!authUser) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const groupId = c.req.param('groupId');
    if (!groupId) {
      throw new AppError(400, 'MISSING_GROUP_ID', 'Group identifier is required');
    }

    const store = c.get('store');
    const membership = await store.getGroupMembership(groupId, authUser.userId);
    if (!membership || membership.bannedAt !== null) {
      throw new AppError(403, 'FORBIDDEN_GROUP_ACCESS', 'You do not have access to this group');
    }

    if (allowedRoles && !allowedRoles.includes(membership.role)) {
      throw new AppError(
        403,
        'INSUFFICIENT_GROUP_ROLE',
        'Your role in this group does not permit this action',
      );
    }

    c.set('groupMembership', {
      groupId,
      userId: authUser.userId,
      role: membership.role,
    });

    await next();
  });
}
