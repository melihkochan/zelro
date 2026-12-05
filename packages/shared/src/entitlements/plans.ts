export const PLAN_TIERS = ['free', 'pro'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export interface PlanEntitlements {
  tier: PlanTier;
  maxActiveGroups: number | null;
  maxMonthlyOcrScans: number | null;
  maxRecurringRulesPerGroup: number | null;
  allowMultiCurrencyAutoFx: boolean;
  allowPdfExport: boolean;
}

export const PLAN_LIMITS: Record<PlanTier, PlanEntitlements> = {
  free: {
    tier: 'free',
    maxActiveGroups: 5,
    maxMonthlyOcrScans: 5,
    maxRecurringRulesPerGroup: 3,
    allowMultiCurrencyAutoFx: false,
    allowPdfExport: false,
  },
  pro: {
    tier: 'pro',
    maxActiveGroups: null,
    maxMonthlyOcrScans: null,
    maxRecurringRulesPerGroup: null,
    allowMultiCurrencyAutoFx: true,
    allowPdfExport: true,
  },
};

export type GroupQuotaCheckResult =
  | {
      allowed: true;
      limit: number | null;
      currentCount: number;
    }
  | {
      allowed: false;
      code: 'PLAN_LIMIT_REACHED';
      upgradeRequired: true;
      limit: number;
      currentCount: number;
    };

/**
 * Checks whether a user on `planTier` is allowed to create another active group.
 * Free users are capped at 5 active groups; the 6th attempt returns a structured upgrade signal.
 */
export function checkGroupCreationEntitlement(
  planTier: PlanTier,
  currentActiveGroupCount: number,
): GroupQuotaCheckResult {
  const limits = PLAN_LIMITS[planTier];
  if (limits.maxActiveGroups === null) {
    return {
      allowed: true,
      limit: null,
      currentCount: currentActiveGroupCount,
    };
  }

  if (currentActiveGroupCount >= limits.maxActiveGroups) {
    return {
      allowed: false,
      code: 'PLAN_LIMIT_REACHED',
      upgradeRequired: true,
      limit: limits.maxActiveGroups,
      currentCount: currentActiveGroupCount,
    };
  }

  return {
    allowed: true,
    limit: limits.maxActiveGroups,
    currentCount: currentActiveGroupCount,
  };
}
