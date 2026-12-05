import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ListGroup, PressableFeedback, Separator, SkeletonGroup } from 'heroui-native';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowLeftRight,
  BarChart2,
  Bell,
  CalendarClock,
  Camera,
  FolderPlus,
  LayoutGrid,
  MapPin,
  Plane,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useUniwind } from 'uniwind';
import {
  AnimatedAvatarGroup,
  MemberAvatarCircle,
} from '@/components/motion/AnimatedAvatarGroup';
import {
  MotionCard,
  SpecularHighlight,
} from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ThemeToggle } from '@/components/motion/ThemeToggle';
import { BrandMark } from '@/components/ui/BrandMark';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { MerchantIcon } from '@/components/ui/MerchantIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import { GroupCard } from '@/features/groups/components/GroupCard';
import {
  computeGlobalCreditsAndDebts,
  computeGroupSummary,
  convertFromTryMinor,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { HeroBalanceCard } from '@/features/home/components/HeroBalanceCard';
import { triggerLightHaptic } from '@/lib/haptics';

const SUNSET_ROUTE_BANNER = require('../../assets/images/istanbul-sunset-route.png');

export default function HomeScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const [isRefreshing, setIsRefreshing] = useState(false);

  const {
    currentUserId,
    currentUser,
    knownUsers,
    friendRelations,
    places,
    displayCurrency,
    cycleDisplayCurrency,
    trendPercent,
    groups,
    subscriptions,
    savingsGoals,
    notifications,
    memories,
    hideBalances,
    toggleHideBalances,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const acceptedFriends = knownUsers.filter(
    (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'accepted',
  );
  const hasIncomingRequests = knownUsers.some(
    (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'incoming_pending',
  );
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;
  const hasUnreadBell = unreadNotifsCount > 0 || hasIncomingRequests;
  const activeTripGroup = groups.find((g) => g.type === 'trip');
  const leadGoal = savingsGoals[0];
  const hasExpenseActivity = groups.some((g) => g.expenses.length > 0);

  const handleSyncPreview = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Grup bakiyeleri ve kurlar güncel', 'info');
    }, 420);
  };

  const { totalCreditMinor, totalDebtMinor, netMinor } = computeGlobalCreditsAndDebts(
    groups,
    currentUserId,
  );

  let creditGroupCount = 0;
  let debtGroupCount = 0;
  for (const g of groups) {
    const { myBalanceMinor } = computeGroupSummary(g, currentUserId);
    if (myBalanceMinor > 0) creditGroupCount += 1;
    else if (myBalanceMinor < 0) debtGroupCount += 1;
  }

  const convertedNet = convertFromTryMinor(netMinor, displayCurrency);
  const convertedCredit = convertFromTryMinor(totalCreditMinor, displayCurrency);
  const convertedDebt = convertFromTryMinor(totalDebtMinor, displayCurrency);

  const incomingTransfers = groups.flatMap((g) => {
    const { transfers } = computeGroupSummary(g, currentUserId);
    const memberById = new Map(g.members.map((m) => [m.userId, m]));
    return transfers
      .filter((t) => t.toUserId === currentUserId)
      .map((t, idx) => {
        const payer = memberById.get(t.fromUserId);
        return {
          id: `credit-${g.id}-${t.fromUserId}-${idx}`,
          kind: 'credit' as const,
          title: `${payer?.firstName ?? 'Üye'} · Alacak Payı`,
          subtitle: `${g.name} · Bekleyen alacak`,
          merchantKey: 'credit',
          amountMinor: Math.abs(t.amountMinor),
          currency: g.currency,
          groupId: g.id,
        };
      });
  });

  const outgoingExpenses = groups.flatMap((g) =>
    g.expenses.map((exp) => ({
      id: exp.id,
      kind: 'expense' as const,
      title: exp.title,
      subtitle: `${g.name} · ${exp.occurredAt}`,
      merchantKey: `${exp.title} ${exp.merchantKey ?? ''} ${exp.categoryName}`,
      amountMinor: -Math.abs(exp.amountMinor),
      currency: exp.currency,
      groupId: g.id,
    })),
  );

  const recentActivities = [
    ...(outgoingExpenses[0] ? [outgoingExpenses[0]] : []),
    ...(incomingTransfers[0] ? [incomingTransfers[0]] : []),
    ...outgoingExpenses.slice(1, 3),
    ...incomingTransfers.slice(1),
  ].slice(0, 4);

  const upcomingSub = subscriptions[0];

  const quickActions = [
    {
      key: 'scan',
      label: 'Fiş Tara',
      icon: <Camera size={18} color="#34D399" />,
      onPress: () => router.push('/scan'),
    },
    {
      key: 'expense',
      label: 'Masraf',
      icon: <Users size={18} color="#34D399" />,
      onPress: () => openSheet({ type: 'add-expense' }),
    },
    {
      key: 'subs',
      label: 'Abonelik',
      icon: <CalendarClock size={18} color="#34D399" />,
      onPress: () => router.push({ pathname: '/analytics', params: { tab: 'subs' } }),
    },
    {
      key: 'fx',
      label: 'Döviz',
      icon: <ArrowLeftRight size={18} color="#34D399" />,
      onPress: () => router.push({ pathname: '/analytics', params: { tab: 'assets' } }),
    },
    {
      key: 'analytics',
      label: 'Analiz',
      icon: <BarChart2 size={18} color="#34D399" />,
      onPress: () => router.push('/analytics'),
    },
  ];

  return (
    <ScreenContainer scrollable>
      {/* Editorial Top Header */}
      <View className="flex-row items-center justify-between pt-1">
        <View className="flex-row items-center gap-2.5 flex-1 pr-2">
          <BrandMark size={38} />
          <View className="flex-1">
            <ZText weight="extrabold" className="text-lg tracking-tight text-foreground" numberOfLines={1}>
              Zelro
            </ZText>
            <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
              Merhaba {currentUser.firstName} · @{currentUser.username}
            </ZText>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'global-search' });
            }}
            accessibilityLabel="Evrensel Arama"
            className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center"
          >
            <Search size={15} color={isLight ? '#0F172A' : '#E2E8F0'} />
          </SpringPressable>

          <ThemeToggle variant="circle-blur" start="top-right" size={16} />

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'notifications' });
            }}
            accessibilityLabel="Bildirimler"
            className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center relative"
          >
            <Bell size={16} color={isLight ? '#0F172A' : '#E2E8F0'} />
            {hasUnreadBell ? (
              <View
                style={{
                  position: 'absolute',
                  top: 7,
                  right: 8,
                  width: 7,
                  height: 7,
                  borderRadius: 999,
                  backgroundColor: '#EF4444',
                  borderWidth: 1.5,
                  borderColor: isLight ? '#F8FAFC' : '#0E1218',
                }}
              />
            ) : null}
          </SpringPressable>

          <SpringPressable
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityLabel="Profili Aç"
            className="relative"
          >
            <MemberAvatarCircle
              member={{
                firstName: currentUser.firstName,
                lastName: currentUser.lastName,
                avatarColors: ['#10B981', '#0D9488'],
                avatarUrl: currentUser.avatarUrl,
                role: 'member',
              }}
              size={36}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: '#10B981',
                borderWidth: 2,
                borderColor: isLight ? '#F4F6F9' : '#000000',
              }}
            />
          </SpringPressable>
        </View>
      </View>

      {/* Luminous Hero Balance Card */}
      <MotionCard index={0}>
        <HeroBalanceCard
          netMinor={convertedNet}
          trendPercent={trendPercent}
          currency={displayCurrency}
          hidden={hideBalances}
          hasActivity={hasExpenseActivity}
          onToggleHidden={toggleHideBalances}
          onCycleCurrency={() => {
            cycleDisplayCurrency();
            showToast('Para birimi görünümü güncellendi', 'info');
          }}
        />
      </MotionCard>

      {/* 5-Icon Fintech Quick Action Strip */}
      <View className="flex-row gap-2">
        {quickActions.map((act) => (
          <SpringPressable
            key={act.key}
            onPress={() => {
              triggerLightHaptic();
              act.onPress();
            }}
            className="flex-1 items-center gap-1.5 rounded-2xl bg-surface border border-border py-2.5 px-1"
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isLight
                  ? 'rgba(16, 185, 129, 0.11)'
                  : 'rgba(16, 185, 129, 0.14)',
                borderWidth: 1,
                borderColor: isLight
                  ? 'rgba(16, 185, 129, 0.22)'
                  : 'rgba(52, 211, 153, 0.22)',
              }}
            >
              {act.icon}
            </View>
            <ZText
              weight="semibold"
              className="text-[10px] text-foreground text-center"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {act.label}
            </ZText>
          </SpringPressable>
        ))}
      </View>

      {/* Zelro AI & Ecosystem Shortcut Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 px-4">
        <View className="flex-row items-center gap-2 pr-6">
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              router.push('/ai');
            }}
            className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2 border"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              borderColor: 'rgba(16, 185, 129, 0.34)',
            }}
          >
            <Sparkles size={13} color="#10B981" />
            <ZText weight="extrabold" style={{ fontSize: 11, color: '#10B981' }}>
              Zelro AI Asistan
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              if (activeTripGroup) {
                router.push(`/trip/${activeTripGroup.id}` as never);
              } else {
                openSheet({ type: 'create-group', defaultType: 'trip' });
              }
            }}
            className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2 border"
            style={{
              backgroundColor: 'rgba(56, 189, 248, 0.12)',
              borderColor: 'rgba(56, 189, 248, 0.32)',
            }}
          >
            <Plane size={13} color="#38BDF8" />
            <ZText weight="extrabold" style={{ fontSize: 11, color: '#38BDF8' }}>
              Travel Mode
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              router.push('/memories');
            }}
            className="flex-row items-center gap-1.5 rounded-full bg-surface border border-border px-3.5 py-2"
          >
            <Camera size={13} color="#38BDF8" />
            <ZText weight="bold" className="text-[11px] text-foreground">
              Anı Haritası ({memories.length})
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              router.push({ pathname: '/analytics', params: { tab: 'goals' } });
            }}
            className="flex-row items-center gap-1.5 rounded-full bg-surface border border-border px-3.5 py-2"
          >
            <Target size={13} color="#F59E0B" />
            <ZText weight="bold" className="text-[11px] text-foreground">
              {leadGoal
                ? `${leadGoal.title} (%${Math.min(100, Math.round((leadGoal.savedMinor / Math.max(1, leadGoal.targetMinor)) * 100))})`
                : 'Hedeflerim'}
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              router.push('/widgets');
            }}
            className="flex-row items-center gap-1.5 rounded-full bg-surface border border-border px-3.5 py-2"
          >
            <LayoutGrid size={13} color="#A78BFA" />
            <ZText weight="bold" className="text-[11px] text-foreground">
              Widgets
            </ZText>
          </SpringPressable>
        </View>
      </ScrollView>

      {/* Active Travel Mode Banner when a trip group exists */}
      {activeTripGroup ? (
        <SpringPressable
          onPress={() => {
            triggerLightHaptic();
            router.push(`/trip/${activeTripGroup.id}` as never);
          }}
        >
          <LinearGradient
            colors={['#0B122B', '#091E24', '#051510']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 24,
              paddingHorizontal: 14,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              borderWidth: 1,
              borderColor: 'rgba(52, 211, 153, 0.30)',
            }}
          >
            <View className="flex-row items-center gap-2.5 flex-1">
              <View
                className="h-9 w-9 rounded-2xl items-center justify-center"
                style={{ backgroundColor: 'rgba(16, 185, 129, 0.22)' }}
              >
                <Plane size={16} color="#34D399" />
              </View>
              <View className="flex-1">
                <ZText weight="extrabold" style={{ fontSize: 12, color: '#FFFFFF' }} numberOfLines={1}>
                  {activeTripGroup.name}
                </ZText>
                <ZText weight="medium" style={{ fontSize: 11, color: '#6EE7B7' }}>
                  Özel Seyahat Modu · {activeTripGroup.members.length} yolcu
                </ZText>
              </View>
            </View>
            <View
              className="rounded-full px-3 py-1.5"
              style={{ backgroundColor: '#10B981' }}
            >
              <ZText weight="extrabold" style={{ fontSize: 11, color: '#03150E' }}>
                Travel Mode →
              </ZText>
            </View>
          </LinearGradient>
        </SpringPressable>
      ) : null}

      {/* Credit & Debt Cards with Mini Spark Bars */}
      <MotionCard index={1}>
        <View className="flex-row gap-2.5">
          <PressableFeedback
            onPress={() => router.push('/(tabs)/groups')}
            className="flex-1 rounded-3xl bg-surface border border-border overflow-hidden relative"
          >
            <SpecularHighlight tintColor="rgba(52, 211, 153, 0.35)" />
            <PressableFeedback.Highlight
              animation={{
                backgroundColor: { value: '#10B981' },
                opacity: { value: [0, 0.1] },
              }}
            />
            <View className="p-3.5 gap-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: 'rgba(16, 185, 129, 0.14)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowDownLeft size={13} color="#34D399" />
                  </View>
                  <ZText weight="semibold" className="text-[11px] text-muted">
                    Alacağın
                  </ZText>
                </View>
              </View>

              <View className="flex-row items-end justify-between gap-2">
                <View className="flex-1">
                  {hideBalances ? (
                    <ZText weight="extrabold" tabular className="text-base text-primary">
                      ••••
                    </ZText>
                  ) : (
                    <CurrencyText
                      amountMinor={convertedCredit}
                      currency={displayCurrency}
                      showSign
                      weight="extrabold"
                      style={{ fontSize: 16 }}
                      className="text-primary"
                    />
                  )}
                  <ZText weight="medium" className="text-[10px] text-muted mt-0.5" numberOfLines={1}>
                    {creditGroupCount > 0
                      ? `▲ ${creditGroupCount} gruptan alacaklı`
                      : 'Alacak beklenmiyor'}
                  </ZText>
                </View>
                <View className="flex-row items-end gap-1 pb-0.5">
                  {[10, 16, 13, 22].map((h, i) => (
                    <View
                      key={i}
                      style={{
                        width: 4,
                        height: h,
                        borderRadius: 3,
                        backgroundColor: i === 3 ? '#10B981' : 'rgba(16, 185, 129, 0.35)',
                      }}
                    />
                  ))}
                </View>
              </View>
            </View>
          </PressableFeedback>

          <PressableFeedback
            onPress={() => router.push('/(tabs)/groups')}
            className="flex-1 rounded-3xl bg-surface border border-border overflow-hidden relative"
          >
            <SpecularHighlight tintColor="rgba(251, 113, 133, 0.35)" />
            <PressableFeedback.Highlight
              animation={{
                backgroundColor: { value: '#FB7185' },
                opacity: { value: [0, 0.1] },
              }}
            />
            <View className="p-3.5 gap-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: 'rgba(244, 63, 94, 0.14)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowUpRight size={13} color="#FB7185" />
                  </View>
                  <ZText weight="semibold" className="text-[11px] text-muted">
                    Borcun
                  </ZText>
                </View>
              </View>

              <View className="flex-row items-end justify-between gap-2">
                <View className="flex-1">
                  {hideBalances ? (
                    <ZText weight="extrabold" tabular className="text-base text-danger">
                      ••••
                    </ZText>
                  ) : (
                    <CurrencyText
                      amountMinor={-Math.abs(convertedDebt)}
                      currency={displayCurrency}
                      weight="extrabold"
                      style={{ fontSize: 16 }}
                      className="text-danger"
                    />
                  )}
                  <ZText weight="medium" className="text-[10px] text-muted mt-0.5" numberOfLines={1}>
                    {debtGroupCount > 0
                      ? `▼ ${debtGroupCount} gruba borçlu`
                      : 'Ödenecek borç yok'}
                  </ZText>
                </View>
                <View className="flex-row items-end gap-1 pb-0.5">
                  {[20, 14, 17, 11].map((h, i) => (
                    <View
                      key={i}
                      style={{
                        width: 4,
                        height: h,
                        borderRadius: 3,
                        backgroundColor: i === 0 ? '#FB7185' : 'rgba(251, 113, 133, 0.35)',
                      }}
                    />
                  ))}
                </View>
              </View>
            </View>
          </PressableFeedback>
        </View>
      </MotionCard>

      {/* Compact Subscription Reminder Strip */}
      {upcomingSub ? (
        <SpringPressable
          onPress={() => router.push({ pathname: '/analytics', params: { tab: 'subs' } })}
          className="rounded-3xl bg-surface border border-border px-4 py-3 flex-row items-center justify-between gap-3"
        >
          <View className="flex-row items-center gap-3 flex-1">
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 16,
                backgroundColor: isLight
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'rgba(16, 185, 129, 0.15)',
                borderWidth: 1,
                borderColor: isLight
                  ? 'rgba(16, 185, 129, 0.24)'
                  : 'rgba(52, 211, 153, 0.24)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CalendarClock size={16} color="#10B981" />
            </View>
            <View className="flex-1">
              <ZText weight="bold" className="text-xs text-foreground">
                Yaklaşan Hatırlatmalar
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
                {upcomingSub.name} aboneliğin {upcomingSub.dueLabel.toLowerCase()} yenileniyor.
              </ZText>
            </View>
          </View>
          <View className="rounded-full bg-surface-secondary border border-border px-3 py-1.5 flex-row items-center gap-1">
            <ZText weight="bold" className="text-[11px] text-foreground">
              Görüntüle
            </ZText>
            <ArrowRight size={11} color="#94A3B8" />
          </View>
        </SpringPressable>
      ) : null}

      {/* Cinematic Istanbul Sunset Discovery Banner */}
      <MotionCard index={2}>
        <SpringPressable
          onPress={() => router.push('/(tabs)/explore')}
          className="rounded-3xl overflow-hidden border border-border relative"
          style={{ height: 168 }}
        >
          <Image
            source={SUNSET_ROUTE_BANNER}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              width: '100%',
              height: '100%',
            }}
            resizeMode="cover"
          />

          <LinearGradient
            colors={['rgba(7, 11, 16, 0.90)', 'rgba(7, 11, 16, 0.62)', 'rgba(7, 11, 16, 0.22)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />

          <View className="flex-1 p-4 justify-between">
            <View className="flex-row items-start justify-between">
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 16,
                  backgroundColor: 'rgba(16, 185, 129, 0.24)',
                  borderWidth: 1,
                  borderColor: 'rgba(52, 211, 153, 0.48)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MapPin size={18} color="#34D399" />
              </View>

              <View
                className="flex-row items-center gap-1.5 rounded-full pl-2 pr-2.5 py-1"
                style={{
                  backgroundColor: 'rgba(7, 11, 16, 0.62)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.22)',
                }}
              >
                {acceptedFriends.length > 0 ? (
                  <AnimatedAvatarGroup
                    members={acceptedFriends.slice(0, 2).map((u) => ({
                      ...u,
                      role: 'member' as const,
                    }))}
                    max={2}
                    size="xs"
                    interactive={false}
                  />
                ) : null}
                <ZText weight="bold" style={{ fontSize: 10, color: '#FFFFFF' }}>
                  {places.length > 0
                    ? `${places.length} pin`
                    : acceptedFriends.length > 0
                      ? `${acceptedFriends.length} arkadaş`
                      : 'İlk pinini ekle'}
                </ZText>
              </View>
            </View>

            <View className="gap-1 pr-20">
              <ZText
                weight="extrabold"
                className="text-lg tracking-tight"
                style={{ color: '#FFFFFF' }}
              >
                Yeni Bir Keşif Yap!
              </ZText>
              <ZText
                weight="medium"
                style={{
                  fontSize: 11,
                  lineHeight: 16,
                  color: 'rgba(255, 255, 255, 0.88)',
                }}
              >
                Sosyal medyadan kaydettiğin mekanları haritana ekle.
              </ZText>
            </View>

            <View className="flex-row">
              <View className="rounded-full bg-white px-3.5 py-1.5 flex-row items-center gap-1.5">
                <MapPin size={12} color="#06140E" />
                <ZText weight="bold" style={{ fontSize: 11, color: '#06140E' }}>
                  Haritayı Aç →
                </ZText>
              </View>
            </View>
          </View>
        </SpringPressable>
      </MotionCard>

      {/* Horizontal Swipeable Groups Carousel (Yeni Grup Aç always first) */}
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1">
            <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
              Ortak Bütçeler ({groups.length})
            </ZText>
            <SpringPressable
              onPress={handleSyncPreview}
              accessibilityLabel="Bakiyeleri Yenile"
              className="h-6 w-6 rounded-full bg-surface-secondary border border-border items-center justify-center shrink-0"
            >
              <RefreshCw size={11} color="#8B93A7" />
            </SpringPressable>
          </View>
          <View className="flex-row items-center gap-2.5 shrink-0">
            <SpringPressable onPress={() => openSheet({ type: 'join-group' })}>
              <View className="flex-row items-center gap-1">
                <QrCode size={13} color="#10B981" />
                <ZText weight="semibold" className="text-xs text-primary">
                  Kod Gir
                </ZText>
              </View>
            </SpringPressable>
            <SpringPressable onPress={() => router.push('/(tabs)/groups')}>
              <ZText weight="semibold" className="text-xs text-primary">
                Tümü →
              </ZText>
            </SpringPressable>
          </View>
        </View>

        {isRefreshing ? (
          <SkeletonGroup
            isLoading
            variant="shimmer"
            animation={{
              shimmer: {
                duration: 900,
                highlightColor: 'rgba(16, 185, 129, 0.22)',
              },
            }}
            className="flex-row gap-3"
          >
            <SkeletonGroup.Item className="h-[184px] w-[218px] rounded-3xl" />
            <SkeletonGroup.Item className="h-[184px] w-[218px] rounded-3xl" />
          </SkeletonGroup>
        ) : (
          <View className="relative">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-4 px-4"
            >
              <View className="flex-row gap-3 pr-10">
                <View style={{ width: 158, minHeight: 184 }}>
                  <SpringPressable
                    onPress={() => openSheet({ type: 'create-group' })}
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.08)',
                      borderWidth: 1.5,
                      borderStyle: 'dashed',
                      borderColor: 'rgba(52, 211, 153, 0.40)',
                      borderRadius: 24,
                      padding: 16,
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 16,
                        backgroundColor: 'rgba(16, 185, 129, 0.16)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FolderPlus size={20} color="#10B981" />
                    </View>
                    <ZText weight="bold" className="text-xs text-foreground text-center">
                      Yeni Grup Aç
                    </ZText>
                    <ZText weight="medium" className="text-[10px] text-muted text-center">
                      İzole alan kur
                    </ZText>
                  </SpringPressable>
                </View>

                {groups.length === 0 ? (
                  <View
                    style={{
                      width: 210,
                      minHeight: 184,
                      borderRadius: 24,
                      padding: 16,
                      justifyContent: 'center',
                      gap: 6,
                    }}
                    className="bg-surface border border-border"
                  >
                    <ZText weight="bold" className="text-xs text-foreground">
                      İlk Grubunu Oluştur
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted leading-4">
                      Tatil, ev veya arkadaş ekibin için izole kasa aç ve harcamaları otomatik bölüş.
                    </ZText>
                  </View>
                ) : (
                  groups.map((group) => (
                    <GroupCard
                      key={group.id}
                      group={group}
                      currentUserId={currentUserId}
                      compact
                      onPress={() =>
                        router.push({
                          pathname: '/group/[id]',
                          params: { id: group.id },
                        })
                      }
                    />
                  ))
                )}
              </View>
            </ScrollView>

            {/* Right edge fade-out mask for natural horizontal scroll cue */}
            <LinearGradient
              pointerEvents="none"
              colors={
                isLight
                  ? ['rgba(244, 246, 249, 0)', 'rgba(244, 246, 249, 0.92)']
                  : ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.88)']
              }
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: -16,
                width: 28,
              }}
            />
          </View>
        )}
      </View>

      {/* Son İşlemler Unified Card */}
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between">
          <ZText weight="bold" className="text-sm text-foreground">
            Son İşlemler
          </ZText>
          <SpringPressable onPress={() => router.push('/analytics')}>
            <ZText weight="semibold" className="text-xs text-primary">
              Tümünü Gör →
            </ZText>
          </SpringPressable>
        </View>

        {recentActivities.length === 0 ? (
          <EmptyStateCard
            variant="folder"
            title="Henüz işlem kaydı yok"
            description="Bir grup oluşturup ilk harcamanı girdiğinde son hareketlerin burada görünür."
            actionLabel={groups.length === 0 ? 'Grup Oluştur' : 'Harcama Ekle'}
            onAction={() =>
              openSheet(
                groups.length === 0
                  ? { type: 'create-group' }
                  : { type: 'add-expense' },
              )
            }
          />
        ) : (
        <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
          {recentActivities.map((act, idx) => {
            const isCredit = act.kind === 'credit';
            return (
              <React.Fragment key={act.id}>
                {idx > 0 ? <Separator style={{ marginHorizontal: 16 }} /> : null}
                <ListGroup.Item
                  onPress={() =>
                    router.push({
                      pathname: '/group/[id]',
                      params: { id: act.groupId },
                    })
                  }
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <ListGroup.ItemPrefix>
                    <MerchantIcon merchantKey={act.merchantKey} size={42} />
                  </ListGroup.ItemPrefix>

                  <ListGroup.ItemContent style={{ gap: 3 }}>
                    <ZText
                      weight="bold"
                      style={{ fontSize: 14, lineHeight: 19 }}
                      className="text-foreground"
                      numberOfLines={1}
                    >
                      {act.title}
                    </ZText>
                    <ZText
                      weight="medium"
                      style={{ fontSize: 12, lineHeight: 16 }}
                      className="text-muted"
                      numberOfLines={1}
                    >
                      {act.subtitle}
                    </ZText>
                  </ListGroup.ItemContent>

                  <ListGroup.ItemSuffix>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isCredit
                            ? 'rgba(16, 185, 129, 0.14)'
                            : 'rgba(244, 63, 94, 0.14)',
                        }}
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={11} color={isLight ? '#059669' : '#10B981'} />
                        ) : (
                          <ArrowUpRight size={11} color={isLight ? '#E11D48' : '#FB7185'} />
                        )}
                      </View>
                      <CurrencyText
                        amountMinor={act.amountMinor}
                        currency={act.currency}
                        showSign={isCredit}
                        weight="extrabold"
                        style={{
                          fontSize: 14,
                          color: isCredit
                            ? isLight
                              ? '#059669'
                              : '#10B981'
                            : isLight
                              ? '#E11D48'
                              : '#FB7185',
                        }}
                      />
                    </View>
                  </ListGroup.ItemSuffix>
                </ListGroup.Item>
              </React.Fragment>
            );
          })}
        </ListGroup>
        )}
      </View>
    </ScreenContainer>
  );
}
