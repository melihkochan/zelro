import { describe, expect, it } from 'vitest';
import {
  calculateMemberBalances,
  formatMinorUnits,
  simplifyDebts,
  splitByExactAmounts,
  splitByPercentages,
  splitEqually,
} from '../index';

describe('money arithmetic & splitting', () => {
  it('splits 100 TRY (10000 kurus) across 3 members with deterministic penny remainder', () => {
    const splits = splitEqually(10_000, ['user-c', 'user-a', 'user-b']);
    expect(splits).toEqual([
      { userId: 'user-a', amountMinor: 3334 },
      { userId: 'user-b', amountMinor: 3333 },
      { userId: 'user-c', amountMinor: 3333 },
    ]);
    const total = splits.reduce((acc, s) => acc + s.amountMinor, 0);
    expect(total).toBe(10_000);
  });

  it('splits by percentage basis points (10,000 bps) with Hamilton remainder distribution', () => {
    const splits = splitByPercentages(1001, [
      { userId: 'u1', percentageBps: 5000 },
      { userId: 'u2', percentageBps: 5000 },
    ]);
    expect(splits.reduce((acc, s) => acc + s.amountMinor, 0)).toBe(1001);
    expect(splits[0]!.amountMinor).toBe(501);
    expect(splits[1]!.amountMinor).toBe(500);
  });

  it('throws when exact amounts do not sum to totalMinor', () => {
    expect(() =>
      splitByExactAmounts(5000, [
        { userId: 'u1', amountMinor: 2500 },
        { userId: 'u2', amountMinor: 2400 },
      ]),
    ).toThrow(/does not match totalMinor/);
  });

  it('formats minor units cleanly', () => {
    const formatted = formatMinorUnits(12550, 'USD', 'en-US');
    expect(formatted).toBe('$125.50');
  });
});

describe('debt simplification engine', () => {
  it('reduces a 3-way circular debt chain to minimal transfers', () => {
    const balances = calculateMemberBalances([
      {
        paidByUserId: 'melih',
        amountMinor: 9000,
        splits: [
          { userId: 'melih', amountMinor: 3000 },
          { userId: 'ayse', amountMinor: 3000 },
          { userId: 'can', amountMinor: 3000 },
        ],
      },
      {
        paidByUserId: 'ayse',
        amountMinor: 6000,
        splits: [
          { userId: 'melih', amountMinor: 2000 },
          { userId: 'ayse', amountMinor: 2000 },
          { userId: 'can', amountMinor: 2000 },
        ],
      },
    ]);

    expect(balances).toEqual({
      melih: 4000,
      ayse: 1000,
      can: -5000,
    });

    const transfers = simplifyDebts(balances);
    expect(transfers).toEqual([
      { fromUserId: 'can', toUserId: 'melih', amountMinor: 4000 },
      { fromUserId: 'can', toUserId: 'ayse', amountMinor: 1000 },
    ]);
  });

  it('simplifies 5-member complex expenses into <= N-1 transfers and zeroes out after settlements', () => {
    const expenses = [
      {
        paidByUserId: 'u1',
        amountMinor: 10_000,
        splits: [
          { userId: 'u1', amountMinor: 2000 },
          { userId: 'u2', amountMinor: 2000 },
          { userId: 'u3', amountMinor: 2000 },
          { userId: 'u4', amountMinor: 2000 },
          { userId: 'u5', amountMinor: 2000 },
        ],
      },
      {
        paidByUserId: 'u2',
        amountMinor: 5000,
        splits: [
          { userId: 'u2', amountMinor: 2500 },
          { userId: 'u3', amountMinor: 2500 },
        ],
      },
    ];

    const balances = calculateMemberBalances(expenses);
    const transfers = simplifyDebts(balances);
    expect(transfers.length).toBeLessThanOrEqual(4);

    // Apply all simplified transfers as settlements -> every balance becomes 0
    const settledBalances = calculateMemberBalances(expenses, transfers);
    expect(simplifyDebts(settledBalances)).toEqual([]);
  });
});
