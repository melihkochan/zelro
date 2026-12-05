import { PLAN_LIMITS, formatMinorUnits, type GroupType } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { Infinity as InfinityIcon, Plane, Plus, QrCode, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useUniwind } from 'uniwind';
import {
  CountFilterPills,
  type CountFilterItem,
} from '@/components/motion/CountFilterPills';
import {
  MotionCard,
  SpecularHighlight,
} from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import { GroupCard } from '@/features/groups/components/GroupCard';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

type FilterType = 'all' | GroupType;

const FILTER_DEFS: Array<{ key: FilterType; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'home', label: 'Ev' },
  { key: 'trip', label: 'Tatil' },
  { key: 'friends', label: 'Arkadaş' },
  { key: 'couple', label: 'Çift' },
];

export default function GroupsScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    currentUserId,
    currentUser,
    groups,
    setPaywallOpen,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const [filter, setFilter] = useState<FilterType>('all');
  const [statusTab, setStatusTab] = useState<'active' | 'archive'>('active');

  const maxFree = PLAN_LIMITS.free.maxActiveGroups ?? 5;
  const isPro = currentUser.planTier === 'pro';

  const totalUniqueMembers = useMemo(
    () => new Set(groups.flatMap((g) => g.members.map((m) => m.userId))).size,
    [groups],
  );

  const totalAllSpendMinor = useMemo(
    () =>
      groups.reduce(
        (acc, g) => acc + g.expenses.reduce((s, e) => s + e.amountMinor, 0),
        0,
      ),
    [groups],
  );

  const filterItems: CountFilterItem<FilterType>[] = useMemo(
    () =>
      FILTER_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        count:
          def.key === 'all'
            ? groups.length
            : groups.filter((g) => g.type === def.key).length,
      })),
    [groups],
  );

  const visibleGroups =
    filter === 'all' ? groups : groups.filter((g) => g.type === filter);
  const activeTripGroup = groups.find((g) => g.type === 'trip');

  return (
    <ScreenContainer scrollable>
      {/* Header */}
      <View className="flex-row items-center justify-between pt-1">
        <View className="flex-1 pr-2">
          <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
            Gruplar
          </ZText>
          <ZText weight="medium" className="text-xs text-muted">
            Her grup yalnızca davetli üyelerin gördüğü izole çalışma alanıdır
          </ZText>
        </View>
        <View className="flex-row items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            isIconOnly
            onPress={() => openSheet({ type: 'join-group' })}
          >
            <QrCode size={16} color="#10B981" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            onPress={() => openSheet({ type: 'create-group' })}
          >
            <Plus size={15} color="#03150E" />
            <Button.Label>Yeni Grup</Button.Label>
          </Button>
        </View>
      </View>

      {/* Travel Mode Quick Launcher */}
      <SpringPressable
        onPress={() => {
          triggerLightHaptic();
          if (activeTripGroup) {
            router.push(`/trip/${activeTripGroup.id}` as never);
          } else {
            openSheet({ type: 'create-group', defaultType: 'trip' });
          }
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
              style={{ backgroundColor: 'rgba(16, 185, 129, 0.20)' }}
            >
              <Plane size={16} color="#34D399" />
            </View>
            <View className="flex-1">
              <ZText weight="extrabold" style={{ fontSize: 12, color: '#FFFFFF' }} numberOfLines={1}>
                {activeTripGroup
                  ? `Zelro Travel Mode · ${activeTripGroup.name}`
                  : 'Zelro Travel Mode'}
              </ZText>
              <ZText weight="medium" style={{ fontSize: 11, color: '#6EE7B7' }} numberOfLines={1}>
                {activeTripGroup
                  ? `${activeTripGroup.members.length} yolcu · Rota, bütçe ve anıları aç`
                  : 'Yeni gezi başlatıp boarding pass ekranını aç'}
              </ZText>
            </View>
          </View>
          <View
            className="rounded-full px-3 py-1.5"
            style={{ backgroundColor: '#10B981' }}
          >
            <ZText weight="extrabold" style={{ fontSize: 11, color: '#03150E' }}>
              {activeTripGroup ? 'Aç →' : 'Başlat →'}
            </ZText>
          </View>
        </LinearGradient>
      </SpringPressable>

      {/* Story-Style Circular Group Quick Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
        <View className="flex-row items-center gap-3.5 px-1 py-1">
          {groups.map((group) => {
            const shortLabel = group.name.split(' ')[0] ?? group.name;
            const ringAccent = group.accentColor ?? '#10B981';
            return (
              <SpringPressable
                key={`story-${group.id}`}
                onPress={() => {
                  triggerLightHaptic();
                  router.push({
                    pathname: '/group/[id]',
                    params: { id: group.id },
                  });
                }}
                style={{ width: 66, alignItems: 'center', gap: 5 }}
              >
                <LinearGradient
                  colors={[ringAccent, '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 999,
                    padding: 2.5,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    className="w-full h-full rounded-full overflow-hidden bg-surface-secondary items-center justify-center"
                    style={{
                      borderWidth: 2,
                      borderColor: isLight ? '#F8FAFC' : '#080B0F',
                    }}
                  >
                    {group.coverImageUrl ? (
                      <Image
                        source={{ uri: group.coverImageUrl }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <ZText weight="extrabold" className="text-base text-primary">
                        {shortLabel.slice(0, 1)}
                      </ZText>
                    )}
                  </View>
                </LinearGradient>
                <ZText
                  weight="semibold"
                  className="text-[11px] text-foreground text-center"
                  numberOfLines={1}
                >
                  {shortLabel}
                </ZText>
              </SpringPressable>
            );
          })}

          {/* Create New Group Story Circle */}
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'create-group' });
            }}
            style={{ width: 66, alignItems: 'center', gap: 5 }}
          >
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 999,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: 'rgba(16, 185, 129, 0.45)',
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Plus size={22} color="#10B981" />
            </View>
            <ZText
              weight="semibold"
              className="text-[11px] text-primary text-center"
              numberOfLines={1}
            >
              Yeni
            </ZText>
          </SpringPressable>
        </View>
      </ScrollView>

      {/* Aktif Gruplar | Arşiv Segmented Toggle */}
      <View className="flex-row gap-1.5 rounded-2xl bg-surface-secondary border border-border p-1">
        {(
          [
            { key: 'active', label: `Aktif Gruplar (${groups.length})` },
            { key: 'archive', label: 'Arşiv' },
          ] as const
        ).map((item) => {
          const active = statusTab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                triggerLightHaptic();
                setStatusTab(item.key);
              }}
              className={`flex-1 py-2 rounded-xl items-center ${
                active ? 'bg-accent' : ''
              }`}
            >
              <ZText
                weight="bold"
                style={{ fontSize: 12, color: active ? '#03150E' : '#94A3B8' }}
              >
                {item.label}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {/* Rich Workspace Capacity Strip (No awkward hollow dark box) */}
      {isPro ? (
        <View
          className="rounded-3xl overflow-hidden border relative"
          style={{
            borderColor: isLight
              ? 'rgba(217, 119, 6, 0.25)'
              : 'rgba(251, 191, 36, 0.24)',
          }}
        >
          <SpecularHighlight tintColor="rgba(251, 191, 36, 0.45)" />
          <LinearGradient
            colors={isLight ? ['#FEF3C7', '#FFFFFF'] : ['#241A07', '#101218']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View className="flex-row items-center gap-3 flex-1">
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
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
                <InfinityIcon size={18} color="#1C1202" strokeWidth={2.4} />
              </LinearGradient>
              <View className="flex-1">
                <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                  Sınırsız Çalışma Alanı
                </ZText>
                <ZText weight="medium" tabular className="text-[11px] text-muted" numberOfLines={1}>
                  {groups.length} aktif grup · {totalUniqueMembers} kişi ·{' '}
                  {formatMinorUnits(totalAllSpendMinor, 'TRY', 'tr-TR')}
                </ZText>
              </View>
            </View>

            <View
              className="rounded-full px-2.5 py-1 border"
              style={{
                backgroundColor: isLight
                  ? 'rgba(245, 158, 11, 0.14)'
                  : 'rgba(251, 191, 36, 0.14)',
                borderColor: isLight
                  ? 'rgba(217, 119, 6, 0.30)'
                  : 'rgba(251, 191, 36, 0.28)',
              }}
            >
              <ZText
                weight="bold"
                style={{ fontSize: 11, color: isLight ? '#B45309' : '#FDE68A' }}
              >
                ∞ Limit Yok
              </ZText>
            </View>
          </LinearGradient>
        </View>
      ) : (
        <View className="rounded-3xl bg-surface border border-border p-4 gap-3 overflow-hidden relative">
          <SpecularHighlight tintColor="rgba(52, 211, 153, 0.35)" />
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <ZText weight="bold" className="text-xs text-foreground">
                Grup Kotası
              </ZText>
              <View className="rounded-full bg-surface-secondary border border-border px-2 py-0.5">
                <ZText weight="extrabold" tabular className="text-[11px] text-foreground">
                  {groups.length} / {maxFree}
                </ZText>
              </View>
            </View>

            <SpringPressable
              onPress={() => setPaywallOpen(true)}
              className="flex-row items-center gap-1 rounded-full px-3 py-1 border"
              style={{
                backgroundColor: isLight
                  ? 'rgba(245, 158, 11, 0.12)'
                  : 'rgba(251, 191, 36, 0.12)',
                borderColor: isLight
                  ? 'rgba(217, 119, 6, 0.28)'
                  : 'rgba(251, 191, 36, 0.28)',
              }}
            >
              <Sparkles size={11} color={isLight ? '#D97706' : '#FBBF24'} />
              <ZText
                weight="bold"
                style={{ fontSize: 11, color: isLight ? '#B45309' : '#FDE68A' }}
              >
                Sınırsız&apos;a Geç
              </ZText>
            </SpringPressable>
          </View>

          {/* 5 Segmented Quota Slot Bars */}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: maxFree }).map((_, idx) => {
              const filled = idx < groups.length;
              const atCap = groups.length >= maxFree;
              return (
                <View
                  key={idx}
                  style={{
                    flex: 1,
                    height: 7,
                    borderRadius: 999,
                    backgroundColor: filled
                      ? atCap
                        ? '#F59E0B'
                        : '#10B981'
                      : isLight
                        ? '#E3E7F0'
                        : '#1E2434',
                  }}
                />
              );
            })}
          </View>
        </View>
      )}

      {/* Animated Filter Pills with Live Category Counts */}
      <CountFilterPills
        items={filterItems}
        value={filter}
        onChange={(next) => {
          triggerLightHaptic();
          setFilter(next);
        }}
      />

      {/* Group Cards */}
      {statusTab === 'archive' ? (
        <EmptyStateCard
          variant="archive"
          title="Arşivlenmiş grup bulunmuyor"
          description="Tamamlanan tatil veya dönem gruplarını arşivlediğinde geçmiş özetleriyle burada kalır."
          actionLabel="Aktif Gruplara Dön"
          onAction={() => setStatusTab('active')}
        />
      ) : (
        <View className="gap-3.5" style={{ overflow: 'visible' }}>
          {visibleGroups.length === 0 ? (
            <EmptyStateCard
              variant="folder"
              title={
                groups.length === 0
                  ? 'Henüz hiç grubun yok'
                  : 'Bu kategoride henüz grup yok'
              }
              description="Arkadaşlarınla ortak masraf ve rota takibi için yeni bir grup başlatabilirsin."
              actionLabel="Yeni Grup Oluştur"
              onAction={() => openSheet({ type: 'create-group' })}
            />
          ) : (
            visibleGroups.map((group, idx) => (
              <MotionCard key={group.id} index={idx} enableLayout>
                <GroupCard
                  group={group}
                  currentUserId={currentUserId}
                  onPress={() =>
                    router.push({
                      pathname: '/group/[id]',
                      params: { id: group.id },
                    })
                  }
                  onCopyInvite={() =>
                    showToast(`Davet kodu kopyalandı: ${group.inviteCode}`, 'info')
                  }
                />
              </MotionCard>
            ))
          )}
        </View>
      )}

      {/* Prominent Bottom Full-Width CTA */}
      <Button
        variant="primary"
        size="lg"
        onPress={() => openSheet({ type: 'create-group' })}
      >
        <Plus size={17} color="#03150E" />
        <Button.Label>Yeni Grup Oluştur</Button.Label>
      </Button>
    </ScreenContainer>
  );
}
