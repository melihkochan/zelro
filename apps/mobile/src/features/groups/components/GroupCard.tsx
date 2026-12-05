import { formatMinorUnits, type GroupType } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { PressableFeedback } from 'heroui-native';
import { CheckCircle2, ChevronRight, Heart, Home, Plane, Users, Wallet } from 'lucide-react-native';
import React from 'react';
import { View, Image } from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedAvatarGroup } from '@/components/motion/AnimatedAvatarGroup';
import { SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { ZText } from '@/components/ui/ZText';
import {
  computeGroupSummary,
  type PreviewGroup,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { InviteCodeBadge } from './InviteCodeBadge';

interface GroupCardProps {
  group: PreviewGroup;
  currentUserId: string;
  compact?: boolean;
  onPress: () => void;
  onCopyInvite?: () => void;
}

interface GroupVisualTheme {
  icon: (size: number) => React.ReactNode;
  iconGradient: readonly [string, string];
  ambientTintDark: readonly [string, string];
  ambientTintLight: readonly [string, string];
  accentHex: string;
}

function getGroupTheme(type: GroupType): GroupVisualTheme {
  switch (type) {
    case 'home':
      return {
        icon: (size) => <Home size={size} color="#FFFFFF" />,
        iconGradient: ['#10B981', '#059669'],
        ambientTintDark: ['rgba(16, 185, 129, 0.14)', 'rgba(12, 14, 20, 0.0)'],
        ambientTintLight: ['rgba(16, 185, 129, 0.10)', 'rgba(255, 255, 255, 0.0)'],
        accentHex: '#10B981',
      };
    case 'trip':
      return {
        icon: (size) => <Plane size={size} color="#FFFFFF" />,
        iconGradient: ['#38BDF8', '#2563EB'],
        ambientTintDark: ['rgba(56, 189, 248, 0.14)', 'rgba(12, 14, 20, 0.0)'],
        ambientTintLight: ['rgba(56, 189, 248, 0.10)', 'rgba(255, 255, 255, 0.0)'],
        accentHex: '#38BDF8',
      };
    case 'couple':
      return {
        icon: (size) => <Heart size={size} color="#FFFFFF" />,
        iconGradient: ['#FB7185', '#E11D48'],
        ambientTintDark: ['rgba(251, 113, 133, 0.14)', 'rgba(12, 14, 20, 0.0)'],
        ambientTintLight: ['rgba(251, 113, 133, 0.10)', 'rgba(255, 255, 255, 0.0)'],
        accentHex: '#FB7185',
      };
    case 'personal':
      return {
        icon: (size) => <Wallet size={size} color="#FFFFFF" />,
        iconGradient: ['#F59E0B', '#EA580C'],
        ambientTintDark: ['rgba(245, 158, 11, 0.14)', 'rgba(12, 14, 20, 0.0)'],
        ambientTintLight: ['rgba(245, 158, 11, 0.10)', 'rgba(255, 255, 255, 0.0)'],
        accentHex: '#F59E0B',
      };
    default:
      return {
        icon: (size) => <Users size={size} color="#FFFFFF" />,
        iconGradient: ['#A78BFA', '#6366F1'],
        ambientTintDark: ['rgba(167, 139, 250, 0.14)', 'rgba(12, 14, 20, 0.0)'],
        ambientTintLight: ['rgba(167, 139, 250, 0.10)', 'rgba(255, 255, 255, 0.0)'],
        accentHex: '#A78BFA',
      };
  }
}

export function GroupCard({
  group,
  currentUserId,
  compact = false,
  onPress,
  onCopyInvite,
}: GroupCardProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const { transfers, myBalanceMinor, totalSpendMinor } = computeGroupSummary(
    group,
    currentUserId,
  );
  const baseVisual = getGroupTheme(group.type);
  const accentHex = group.accentColor ?? baseVisual.accentHex;
  const visual: GroupVisualTheme = group.accentColor
    ? {
        ...baseVisual,
        accentHex,
        iconGradient: [accentHex, accentHex],
      }
    : baseVisual;
  const ambientColors = group.accentColor
    ? ([`${accentHex}24`, isLight ? 'rgba(255, 255, 255, 0.0)' : 'rgba(12, 14, 20, 0.0)'] as const)
    : isLight
      ? baseVisual.ambientTintLight
      : baseVisual.ambientTintDark;

  if (compact) {
    return (
      <View style={{ width: 218 }}>
        <PressableFeedback
          onPress={onPress}
          className="rounded-3xl bg-surface border border-border overflow-hidden relative"
        >
          <SpecularHighlight tintColor={`${visual.accentHex}55`} />
          <PressableFeedback.Highlight
            animation={{
              backgroundColor: { value: visual.accentHex },
              opacity: { value: [0, 0.1] },
            }}
          />
          <LinearGradient
            colors={[ambientColors[0], ambientColors[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 16, gap: 13 }}
          >
            <View className="flex-row items-center justify-between">
              <LinearGradient
                colors={[visual.iconGradient[0], visual.iconGradient[1]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {visual.icon(18)}
              </LinearGradient>

              <AnimatedAvatarGroup
                members={group.members}
                max={3}
                size="xs"
                interactive={false}
              />
            </View>

            <View className="gap-0.5">
              <ZText weight="bold" className="text-base text-foreground" numberOfLines={1}>
                {group.name}
              </ZText>
              <ZText weight="medium" className="text-xs text-muted">
                {group.members.length} üye · {group.expenses.length} harcama
              </ZText>
            </View>

            <View className="pt-2.5 border-t border-border gap-1.5">
              <View className="flex-row items-center justify-between">
                <ZText weight="medium" className="text-[11px] text-muted">
                  {myBalanceMinor > 0
                    ? 'Alacağın'
                    : myBalanceMinor < 0
                      ? 'Borcun'
                      : 'Hesap denk'}
                </ZText>
                <ZText weight="bold" tabular className="text-[11px] text-muted">
                  %{Math.min(100, Math.max(12, Math.round((totalSpendMinor / 600_000) * 100)))}
                </ZText>
              </View>
              <CurrencyText
                amountMinor={myBalanceMinor}
                currency={group.currency}
                showSign
                weight="extrabold"
                className={`text-base ${
                  myBalanceMinor > 0
                    ? 'text-primary'
                    : myBalanceMinor < 0
                      ? 'text-danger'
                      : 'text-muted'
                }`}
              />
              <View
                className="bg-surface-secondary"
                style={{ height: 5, borderRadius: 999, overflow: 'hidden' }}
              >
                <View
                  style={{
                    width: `${Math.min(100, Math.max(18, Math.round((totalSpendMinor / 600_000) * 100)))}%`,
                    height: 5,
                    borderRadius: 999,
                    backgroundColor: visual.accentHex,
                  }}
                />
              </View>
            </View>
          </LinearGradient>
        </PressableFeedback>
      </View>
    );
  }

  // Actionable settlement hint tailored to current user
  const myIncoming = transfers.find((t) => t.toUserId === currentUserId);
  const myOutgoing = transfers.find((t) => t.fromUserId === currentUserId);
  const memberById = new Map(group.members.map((m) => [m.userId, m]));

  let statusLine = 'Bu grupta tüm hesaplar denk';
  let statusTone: 'credit' | 'debt' | 'settled' = 'settled';

  if (myOutgoing) {
    const recipient = memberById.get(myOutgoing.toUserId);
    statusLine = `${recipient?.firstName ?? 'Üye'}'a ${formatMinorUnits(
      myOutgoing.amountMinor,
      group.currency,
      'tr-TR',
    )} ödemen var`;
    statusTone = 'debt';
  } else if (myIncoming) {
    const payer = memberById.get(myIncoming.fromUserId);
    statusLine = `${payer?.firstName ?? 'Üye'} sana ${formatMinorUnits(
      myIncoming.amountMinor,
      group.currency,
      'tr-TR',
    )} ödeyecek`;
    statusTone = 'credit';
  } else if (transfers.length > 0) {
    statusLine = `${transfers.length} bekleyen grup transferi`;
  }

  return (
    <PressableFeedback onPress={onPress} style={{ overflow: 'visible' }}>
      <View
        className="rounded-3xl bg-surface border border-border relative"
        style={{ overflow: 'visible' }}
      >
        {/* Clipped ambient gradient + specular rim + radial ripple so member tooltips still float cleanly above */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 24,
            overflow: 'hidden',
          }}
        >
          <SpecularHighlight tintColor={`${visual.accentHex}66`} />
          <LinearGradient
            colors={[ambientColors[0], ambientColors[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.9, y: 0.9 }}
            style={{ flex: 1 }}
          />
          <PressableFeedback.Ripple
            animation={{
              backgroundColor: { value: visual.accentHex },
              opacity: { value: [0, 0.16, 0] },
            }}
          />
        </View>

        <View className="p-4 gap-3" style={{ overflow: 'visible' }}>
          {/* Top Header: Icon + Name + Prominent Net Balance */}
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-3 flex-1">
              {group.coverImageUrl ? (
                <View style={{ width: 54, height: 54, position: 'relative' }}>
                  <View
                    className="w-full h-full rounded-2xl overflow-hidden"
                    style={{
                      width: 54,
                      height: 54,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.18)',
                    }}
                  >
                    <Image
                      source={{ uri: group.coverImageUrl }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                    />
                  </View>
                  <LinearGradient
                    colors={[visual.iconGradient[0], visual.iconGradient[1]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      position: 'absolute',
                      bottom: -2,
                      right: -2,
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: isLight ? '#FFFFFF' : '#0E1218',
                    }}
                  >
                    {visual.icon(11)}
                  </LinearGradient>
                </View>
              ) : (
                <LinearGradient
                  colors={[visual.iconGradient[0], visual.iconGradient[1]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 15,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {visual.icon(20)}
                </LinearGradient>
              )}

              <View className="flex-1">
                <ZText
                  weight="extrabold"
                  className="text-base text-foreground"
                  numberOfLines={1}
                >
                  {group.name}
                </ZText>
                <ZText weight="medium" className="text-xs text-muted mt-0.5" numberOfLines={1}>
                  {group.expenses.length} harcama · Toplam{' '}
                  {formatMinorUnits(totalSpendMinor, group.currency, 'tr-TR')}
                </ZText>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <View className="items-end">
                <CurrencyText
                  amountMinor={myBalanceMinor}
                  currency={group.currency}
                  showSign
                  weight="extrabold"
                  className={`text-base ${
                    myBalanceMinor > 0
                      ? 'text-primary'
                      : myBalanceMinor < 0
                        ? 'text-danger'
                        : 'text-muted'
                  }`}
                />
                <ZText weight="semibold" className="text-[10px] text-muted">
                  {myBalanceMinor > 0
                    ? 'Alacağın'
                    : myBalanceMinor < 0
                      ? 'Borcun'
                      : 'Hesap denk'}
                </ZText>
              </View>
              <ChevronRight size={17} color="#8B93A7" />
            </View>
          </View>

          {/* Actionable Settlement Hint */}
          <View className="flex-row items-center gap-2 rounded-2xl bg-surface-secondary/75 border border-border px-3 py-2">
            {statusTone === 'settled' ? (
              <CheckCircle2 size={13} color="#10B981" />
            ) : (
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 999,
                  backgroundColor: statusTone === 'credit' ? '#10B981' : '#F43F5E',
                }}
              />
            )}
            <ZText weight="semibold" className="text-xs text-foreground flex-1" numberOfLines={1}>
              {statusLine}
            </ZText>
          </View>

          {/* Interactive Footer: beUI AnimatedAvatarGroup + Invite Code Pill */}
          <View
            className="flex-row items-center justify-between pt-2 border-t border-border"
            style={{ overflow: 'visible', zIndex: 30 }}
          >
            <AnimatedAvatarGroup
              members={group.members}
              max={3}
              size="sm"
              interactive
              onSelectMember={(member) =>
                router.push({
                  pathname: '/user/[id]',
                  params: { id: member.userId },
                })
              }
            />

            <InviteCodeBadge
              code={group.inviteCode}
              approvalRequired={group.approvalRequired}
              onPress={onCopyInvite}
            />
          </View>
        </View>
      </View>
    </PressableFeedback>
  );
}
