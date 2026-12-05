import { Copy, Lock } from 'lucide-react-native';
import React from 'react';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { copyToClipboard } from '@/lib/clipboard';

interface InviteCodeBadgeProps {
  code: string;
  approvalRequired: boolean;
  onPress?: () => void;
}

export function InviteCodeBadge({
  code,
  approvalRequired,
  onPress,
}: InviteCodeBadgeProps) {
  return (
    <SpringPressable
      onPress={(e) => {
        e.stopPropagation?.();
        void copyToClipboard(code);
        onPress?.();
      }}
      className="h-8 flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-2.5"
    >
      {approvalRequired ? <Lock size={11} color="#10B981" /> : null}
      <ZText
        weight="bold"
        tabular
        className="text-[11px] text-foreground tracking-wider"
      >
        {code}
      </ZText>
      <Copy size={11} color="#8B93A7" />
    </SpringPressable>
  );
}
