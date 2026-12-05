import type { MemberRole, PlanTier } from '@zelro/shared';
import type { ApiStore } from '../services/data-store';

export interface AuthUserContext {
  userId: string;
  email: string;
  planTier: PlanTier;
}

export interface GroupMembershipContext {
  groupId: string;
  userId: string;
  role: MemberRole;
}

export interface EnvBindings {
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  REVENUECAT_WEBHOOK_SECRET?: string;
  ENVIRONMENT?: string;
  GROUP_ROOM?: DurableObjectNamespace;
}

export interface AppVariables {
  requestId: string;
  store: ApiStore;
  authUser?: AuthUserContext;
  groupMembership?: GroupMembershipContext;
}

export type AppEnv = {
  Bindings: EnvBindings;
  Variables: AppVariables;
};
