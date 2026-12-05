import type { CurrencyCode, SimplifiedTransfer } from '@zelro/shared';
import * as Clipboard from 'expo-clipboard';
import { Button } from 'heroui-native';
import { ArrowRight, Check, Copy } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { ZText } from '@/components/ui/ZText';
import {
  type PreviewMember,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

interface DebtTransferCardProps {
  transfer: SimplifiedTransfer;
  currency: CurrencyCode;
  members: PreviewMember[];
  onSettle?: () => void;
}

export function DebtTransferCard({
  transfer,
  currency,
  members,
  onSettle,
}: DebtTransferCardProps) {
  const showToast = useDemoWorkspaceStore((s) => s.showToast);
  const [copied, setCopied] = useState(false);

  const fromMember = members.find((m) => m.userId === transfer.fromUserId);
  const toMember = members.find((m) => m.userId === transfer.toUserId);

  const demoIban = `TR48 0006 2000 ${String(Math.abs(transfer.amountMinor)).slice(0, 4).padStart(4, '4')} 8910 01`;

  const handleCopyFast = async () => {
    triggerLightHaptic();
    await Clipboard.setStringAsync(demoIban).catch(() => {});
    setCopied(true);
    showToast(
      `${toMember?.firstName ?? 'Üye'} FAST IBAN kopyalandı: ${demoIban}`,
      'info',
    );
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <View className="rounded-3xl bg-surface border border-border p-4 gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 flex-1">
          <ZText weight="semibold" className="text-sm text-foreground" numberOfLines={1}>
            {fromMember ? `${fromMember.firstName} ${fromMember.lastName}` : 'Üye'}
          </ZText>
          <ArrowRight size={14} color="#8B93A7" />
          <ZText weight="semibold" className="text-sm text-primary" numberOfLines={1}>
            {toMember ? `${toMember.firstName} ${toMember.lastName}` : 'Üye'}
          </ZText>
        </View>
        <CurrencyText
          amountMinor={transfer.amountMinor}
          currency={currency}
          weight="extrabold"
          style={{ fontSize: 16 }}
          className="text-foreground"
        />
      </View>

      <View className="flex-row gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          onPress={() => void handleCopyFast()}
        >
          {copied ? (
            <Check size={13} color="#10B981" />
          ) : (
            <Copy size={13} color="#10B981" />
          )}
          <Button.Label>{copied ? 'IBAN Kopyalandı' : 'IBAN / FAST Kopyala'}</Button.Label>
        </Button>

        {onSettle ? (
          <Button variant="primary" size="sm" className="flex-1" onPress={onSettle}>
            <Button.Label>Ödendi İşaretle</Button.Label>
          </Button>
        ) : null}
      </View>
    </View>
  );
}
