export interface SplitShare {
  userId: string;
  amountMinor: number;
  percentageBps?: number;
}

/**
 * Validates that a numeric value is a finite safe integer representing minor units.
 */
export function assertMinorInt(value: number, fieldName = 'amountMinor'): number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${fieldName} must be a safe integer in minor units`);
  }
  return value;
}

/**
 * Splits a positive total minor-unit amount equally across participants,
 * distributing any remainder pennies deterministically to the first N sorted participants.
 */
export function splitEqually(
  totalMinor: number,
  participantIds: readonly string[],
): SplitShare[] {
  assertMinorInt(totalMinor, 'totalMinor');
  if (totalMinor <= 0) {
    throw new Error('totalMinor must be greater than zero');
  }
  const uniqueIds = Array.from(new Set(participantIds));
  if (uniqueIds.length === 0) {
    throw new Error('At least one participant is required');
  }

  const ordered = [...uniqueIds].sort((a, b) => a.localeCompare(b));
  const count = ordered.length;
  const baseShare = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;

  return ordered.map((userId, idx) => ({
    userId,
    amountMinor: baseShare + (idx < remainder ? 1 : 0),
  }));
}

/**
 * Splits a positive total minor-unit amount by basis points (100% = 10,000 bps).
 * Remainder pennies are distributed by largest fractional remainder (Hamilton method).
 */
export function splitByPercentages(
  totalMinor: number,
  sharesBps: ReadonlyArray<{ userId: string; percentageBps: number }>,
): SplitShare[] {
  assertMinorInt(totalMinor, 'totalMinor');
  if (totalMinor <= 0) {
    throw new Error('totalMinor must be greater than zero');
  }
  if (sharesBps.length === 0) {
    throw new Error('At least one percentage share is required');
  }

  const seen = new Set<string>();
  let totalBps = 0;
  for (const item of sharesBps) {
    if (seen.has(item.userId)) {
      throw new Error(`Duplicate participant in percentage split: ${item.userId}`);
    }
    seen.add(item.userId);
    assertMinorInt(item.percentageBps, 'percentageBps');
    if (item.percentageBps < 0) {
      throw new Error('percentageBps cannot be negative');
    }
    totalBps += item.percentageBps;
  }

  if (totalBps !== 10_000) {
    throw new Error(`Percentage shares must sum to 10000 bps, got ${totalBps}`);
  }

  const rawAllocations = sharesBps.map((item) => {
    const numerator = totalMinor * item.percentageBps;
    const floorAmount = Math.floor(numerator / 10_000);
    const remainderNumerator = numerator % 10_000;
    return {
      userId: item.userId,
      percentageBps: item.percentageBps,
      floorAmount,
      remainderNumerator,
    };
  });

  const allocatedSum = rawAllocations.reduce((acc, a) => acc + a.floorAmount, 0);
  let remainingPennies = totalMinor - allocatedSum;

  const byRemainder = [...rawAllocations].sort((a, b) => {
    if (b.remainderNumerator !== a.remainderNumerator) {
      return b.remainderNumerator - a.remainderNumerator;
    }
    return a.userId.localeCompare(b.userId);
  });

  const bonusMap = new Map<string, number>();
  for (const item of byRemainder) {
    if (remainingPennies <= 0) break;
    bonusMap.set(item.userId, 1);
    remainingPennies -= 1;
  }

  return rawAllocations.map((item) => ({
    userId: item.userId,
    amountMinor: item.floorAmount + (bonusMap.get(item.userId) ?? 0),
    percentageBps: item.percentageBps,
  }));
}

/**
 * Validates and normalizes exact minor-unit split amounts against totalMinor.
 */
export function splitByExactAmounts(
  totalMinor: number,
  exactShares: ReadonlyArray<{ userId: string; amountMinor: number }>,
): SplitShare[] {
  assertMinorInt(totalMinor, 'totalMinor');
  if (totalMinor <= 0) {
    throw new Error('totalMinor must be greater than zero');
  }
  if (exactShares.length === 0) {
    throw new Error('At least one exact share is required');
  }

  const seen = new Set<string>();
  let sum = 0;

  const normalized = exactShares.map((item) => {
    if (seen.has(item.userId)) {
      throw new Error(`Duplicate participant in exact split: ${item.userId}`);
    }
    seen.add(item.userId);
    assertMinorInt(item.amountMinor, 'exactShare.amountMinor');
    if (item.amountMinor < 0) {
      throw new Error('Split share cannot be negative');
    }
    sum += item.amountMinor;
    return {
      userId: item.userId,
      amountMinor: item.amountMinor,
    };
  });

  if (sum !== totalMinor) {
    throw new Error(`Exact shares sum (${sum}) does not match totalMinor (${totalMinor})`);
  }

  return normalized;
}
