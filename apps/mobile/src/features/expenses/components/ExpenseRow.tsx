import React from 'react';
import { View } from 'react-native';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { MerchantIcon } from '@/components/ui/MerchantIcon';
import { ZText } from '@/components/ui/ZText';
import type { PreviewExpense, PreviewMember } from '@/features/groups/store/useDemoWorkspaceStore';

interface ExpenseRowProps {
  expense: PreviewExpense;
  members: PreviewMember[];
  currentUserId: string;
}

export function ExpenseRow({ expense, members, currentUserId }: ExpenseRowProps) {
  const payer = members.find((m) => m.userId === expense.paidByUserId);
  const mySplit = expense.splits.find((s) => s.userId === currentUserId);

  return (
    <View className="flex-row items-center justify-between rounded-2xl bg-surface border border-border px-3.5 py-3 gap-3">
      <View className="flex-row items-center gap-3 flex-1">
        <MerchantIcon merchantKey={expense.merchantKey ?? expense.categoryName} size={40} />
        <View className="flex-1 gap-0.5">
          <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
            {expense.title}
          </ZText>
          <ZText weight="medium" className="text-xs text-muted" numberOfLines={1}>
            {payer ? `${payer.firstName} ${payer.lastName}` : 'Üye'} · {expense.occurredAt}
          </ZText>
        </View>
      </View>

      <View className="items-end gap-0.5">
        <CurrencyText
          amountMinor={expense.amountMinor}
          currency={expense.currency}
          weight="extrabold"
          className="text-sm text-foreground"
        />
        {mySplit ? (
          <ZText weight="medium" className="text-[11px] text-muted">
            Payın:{' '}
            <CurrencyText
              amountMinor={mySplit.amountMinor}
              currency={expense.currency}
              weight="semibold"
              className="text-[11px] text-muted"
            />
          </ZText>
        ) : null}
      </View>
    </View>
  );
}
