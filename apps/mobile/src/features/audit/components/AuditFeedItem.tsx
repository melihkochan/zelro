import { CheckCircle2, Lock, Receipt } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import type { PreviewAuditEntry } from '@/features/groups/store/useDemoWorkspaceStore';

interface AuditFeedItemProps {
  entry: PreviewAuditEntry;
  isLast?: boolean;
}

export function AuditFeedItem({ entry, isLast = false }: AuditFeedItemProps) {
  const iconNode =
    entry.kind === 'settlement' ? (
      <CheckCircle2 size={15} color="#38BDF8" />
    ) : entry.kind === 'security' ? (
      <Lock size={15} color="#F59E0B" />
    ) : (
      <Receipt size={15} color="#10B981" />
    );

  const badgeBg =
    entry.kind === 'settlement'
      ? 'bg-sky-500/15'
      : entry.kind === 'security'
        ? 'bg-amber-500/15'
        : 'bg-emerald-500/15';

  return (
    <View className="flex-row gap-3">
      {/* Timeline Rail */}
      <View className="items-center">
        <View className={`h-8 w-8 rounded-xl items-center justify-center ${badgeBg}`}>
          {iconNode}
        </View>
        {!isLast ? <View className="w-[1px] flex-1 bg-border my-1" /> : null}
      </View>

      <View className="flex-1 rounded-2xl bg-surface border border-border p-3.5 mb-2.5 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs font-bold text-primary" numberOfLines={1}>
            {entry.groupName}
          </Text>
          <Text className="text-[11px] text-muted">{entry.createdAt}</Text>
        </View>
        <Text className="text-sm font-medium text-foreground leading-5">
          {entry.actorName}{' '}
          <Text className="text-xs font-normal text-muted">
            @{entry.actorUsername}
          </Text>{' '}
          · {entry.summary}
        </Text>
      </View>
    </View>
  );
}
