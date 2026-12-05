import { assertMinorInt } from './money';

export interface LedgerExpenseInput {
  paidByUserId: string;
  amountMinor: number;
  splits: ReadonlyArray<{
    userId: string;
    amountMinor: number;
  }>;
}

export interface LedgerSettlementInput {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

export interface SimplifiedTransfer {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

/**
 * Computes net balance per member in integer minor units.
 * Positive balance => others owe this member.
 * Negative balance => this member owes others.
 */
export function calculateMemberBalances(
  expenses: readonly LedgerExpenseInput[],
  settlements: readonly LedgerSettlementInput[] = [],
): Record<string, number> {
  const balances = new Map<string, number>();

  const addDelta = (userId: string, delta: number) => {
    balances.set(userId, (balances.get(userId) ?? 0) + delta);
  };

  for (const expense of expenses) {
    const total = assertMinorInt(expense.amountMinor, 'expense.amountMinor');
    addDelta(expense.paidByUserId, total);

    let splitSum = 0;
    for (const split of expense.splits) {
      const share = assertMinorInt(split.amountMinor, 'split.amountMinor');
      splitSum += share;
      addDelta(split.userId, -share);
    }

    if (splitSum !== total) {
      throw new Error(
        `Expense splits sum (${splitSum}) does not equal expense amount (${total})`,
      );
    }
  }

  for (const settlement of settlements) {
    const amount = assertMinorInt(settlement.amountMinor, 'settlement.amountMinor');
    if (amount <= 0) {
      throw new Error('Settlement amountMinor must be positive');
    }
    // Payer (fromUserId) reduces their debt (balance goes up); receiver's owed credit goes down.
    addDelta(settlement.fromUserId, amount);
    addDelta(settlement.toUserId, -amount);
  }

  const result: Record<string, number> = {};
  for (const [userId, balance] of balances.entries()) {
    result[userId] = balance;
  }
  return result;
}

/**
 * Greedy minimum-transfer cash-flow simplification algorithm.
 * Guarantees transfer count <= (N - 1) and all transfers > 0 minor units.
 */
export function simplifyDebts(
  balances: Readonly<Record<string, number>>,
): SimplifiedTransfer[] {
  const creditors: Array<{ userId: string; amount: number }> = [];
  const debtors: Array<{ userId: string; amount: number }> = [];
  let netCheck = 0;

  for (const [userId, rawBalance] of Object.entries(balances)) {
    const balance = assertMinorInt(rawBalance, `balance[${userId}]`);
    netCheck += balance;
    if (balance > 0) {
      creditors.push({ userId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    }
  }

  if (netCheck !== 0) {
    throw new Error(`Net group balances must sum to 0, got ${netCheck}`);
  }

  const sortDesc = (
    a: { userId: string; amount: number },
    b: { userId: string; amount: number },
  ) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.userId.localeCompare(b.userId);
  };

  creditors.sort(sortDesc);
  debtors.sort(sortDesc);

  const transfers: SimplifiedTransfer[] = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx]!;
    const debtor = debtors[dIdx]!;

    const transferAmount = Math.min(creditor.amount, debtor.amount);
    if (transferAmount > 0) {
      transfers.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amountMinor: transferAmount,
      });
    }

    creditor.amount -= transferAmount;
    debtor.amount -= transferAmount;

    if (creditor.amount === 0) cIdx += 1;
    if (debtor.amount === 0) dIdx += 1;
  }

  return transfers;
}
