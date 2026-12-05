import { formatMinorUnits } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Button,
  Chip,
  ListGroup,
  Separator,
  Switch,
  Tabs,
} from 'heroui-native';
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  HardDriveDownload,
  ImagePlus,
  Map as MapIcon,
  MapPin,
  Plane,
  Plus,
  Receipt,
  Settings,
  Sun,
  Undo2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect } from 'react-native-svg';
import { useUniwind } from 'uniwind';
import { AnimatedAvatarGroup, MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { NotFoundGlitch } from '@/components/motion/NotFoundGlitch';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ZText } from '@/components/ui/ZText';
import { DebtTransferCard } from '@/features/expenses/components/DebtTransferCard';
import { ZelroVectorMap } from '@/features/explore/components/ZelroVectorMap';
import type { VectorMemoryPin } from '@/features/explore/components/ZelroVectorMap.types';
import {
  computeGroupSummary,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { GroupMemoriesWall } from '@/features/memories/components/GroupMemoriesWall';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

type TravelDockTab = 'route' | 'map' | 'memories' | 'crew';

const STAR_DOTS = Array.from({ length: 34 }, (_, idx) => {
  const x = ((idx * 37 + 13) % 96) + 2;
  const y = ((idx * 53 + 19) % 280) + 8;
  const r = idx % 5 === 0 ? 1.5 : idx % 2 === 0 ? 1 : 0.7;
  const opacity = idx % 4 === 0 ? 0.72 : idx % 3 === 0 ? 0.45 : 0.28;
  return { id: idx, xPct: `${x}%`, y, r, opacity };
});

function StarFieldBackdrop({ isLight }: { isLight: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 320,
      }}
    >
      <Svg width="100%" height={320}>
        {STAR_DOTS.map((star) => (
          <Circle
            key={star.id}
            cx={star.xPct}
            cy={star.y}
            r={star.r}
            fill={isLight ? '#10B981' : '#E2E8F0'}
            opacity={isLight ? star.opacity * 0.25 : star.opacity}
          />
        ))}
      </Svg>
    </View>
  );
}

function BoardingBarcode({ seed, isLight }: { seed: string; isLight: boolean }) {
  const bars = useMemo(() => {
    const out: Array<{ x: number; w: number }> = [];
    let x = 0;
    for (let i = 0; i < 38; i += 1) {
      const charCode = seed.charCodeAt(i % Math.max(1, seed.length)) || 65;
      const w = ((charCode + i * 7) % 3) + 1.5;
      out.push({ x, w });
      x += w + (((charCode + i) % 2) + 1.8);
    }
    return { items: out, totalW: Math.max(120, Math.ceil(x)) };
  }, [seed]);

  return (
    <Svg width="100%" height={32} viewBox={`0 0 ${bars.totalW} 32`} preserveAspectRatio="none">
      {bars.items.map((b, idx) => (
        <Rect
          key={idx}
          x={b.x}
          y={0}
          width={b.w}
          height={32}
          rx={0.6}
          fill={isLight ? '#0F172A' : '#F8FAFC'}
          opacity={idx % 4 === 0 ? 0.92 : 0.62}
        />
      ))}
    </Svg>
  );
}

export default function TravelModeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const insets = useSafeAreaInsets();

  const {
    currentUserId,
    knownUsers,
    friendRelations,
    groups,
    places,
    tripStops,
    memories,
    openSheet,
    showToast,
    toggleTripStopCompleted,
    convertTripStopToExpense,
    revertTripStopExpense,
    addSavedPlaceToGroupTrip,
    inviteFriendToGroup,
    recordTransferSettlement,
  } = useDemoWorkspaceStore();

  const group = groups.find((g) => g.id === id);
  const [dockTab, setDockTab] = useState<TravelDockTab>('route');
  const [dayFilter, setDayFilter] = useState<'all' | number>('all');
  const [offlineReady, setOfflineReady] = useState(true);

  const groupStops = useMemo(
    () => tripStops.filter((s) => s.groupId === id),
    [tripStops, id],
  );
  const groupMemories = useMemo(
    () => memories.filter((m) => m.groupId === id),
    [memories, id],
  );
  const dayNumbers = useMemo(
    () => Array.from(new Set(groupStops.map((s) => s.dayNumber))).sort((a, b) => a - b),
    [groupStops],
  );
  const visibleStops = useMemo(
    () =>
      dayFilter === 'all'
        ? groupStops
        : groupStops.filter((s) => s.dayNumber === dayFilter),
    [groupStops, dayFilter],
  );

  const memoryPins = useMemo<VectorMemoryPin[]>(
    () =>
      groupMemories.map((m) => ({
        id: `tmem-${m.id}`,
        latitude: m.latitude ?? groupStops[0]?.latitude ?? 41.0082,
        longitude: m.longitude ?? groupStops[0]?.longitude ?? 28.9784,
        photoUrl: m.photoUrl,
        count: 1,
        title: m.caption,
        mood: m.mood,
        placeId: m.placeId,
        groupId: m.groupId,
      })),
    [groupMemories, groupStops],
  );

  const mapCenter: readonly [number, number] = useMemo(() => {
    if (visibleStops.length > 0) {
      const s = visibleStops[0]!;
      return [s.longitude, s.latitude];
    }
    if (places.length > 0) {
      return [places[0]!.longitude, places[0]!.latitude];
    }
    return [31.119, 41.0882];
  }, [visibleStops, places]);

  if (!group) {
    return (
      <View className="flex-1 bg-background justify-center px-4">
        <NotFoundGlitch
          code="404"
          title="Gezi alanı bulunamadı"
          description="Bu gezi silinmiş olabilir."
          homeLabel="Gruplara Dön"
          onHome={() => router.replace('/(tabs)/groups')}
        />
      </View>
    );
  }

  const { transfers, myBalanceMinor, totalSpendMinor } = computeGroupSummary(
    group,
    currentUserId,
  );
  const memberCount = Math.max(1, group.members.length);
  const perPersonSpentMinor = Math.round(totalSpendMinor / memberCount);
  const plannedStopsMinor = groupStops.reduce((s, x) => s + x.estimatedCostMinor, 0);
  const budgetTargetMinor =
    group.budgetMinor && group.budgetMinor > 0
      ? group.budgetMinor
      : Math.max(plannedStopsMinor, totalSpendMinor, 1);
  const budgetPct = Math.min(100, Math.round((totalSpendMinor / budgetTargetMinor) * 100));

  const invitableFriends = knownUsers.filter(
    (u) =>
      u.userId !== currentUserId &&
      friendRelations[u.userId] === 'accepted' &&
      !group.members.some((m) => m.userId === u.userId),
  );

  const nearbyCandidates = places.filter(
    (p) => !groupStops.some((s) => s.title.toLowerCase() === p.title.toLowerCase()),
  );

  const glassCardBg = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(30, 27, 75, 0.42)';
  const ticketCardBg = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(18, 25, 56, 0.68)';
  const glassCardBorder = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.18)';
  const subLabelColor = isLight ? '#64748B' : '#94A3B8';
  const primaryTextColor = isLight ? '#0F172A' : '#F8FAFC';
  const accentMintColor = isLight ? '#047857' : '#6EE7B7';

  return (
    <View style={{ flex: 1 }}>
      {/* Full-Screen Cosmic Starry Backdrop */}
      <LinearGradient
        colors={
          isLight
            ? ['#EEF2FF', '#ECFEFF', '#F0FDF4', '#F8FAFC']
            : ['#170B3B', '#11163A', '#0A1628', '#060B18']
        }
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <StarFieldBackdrop isLight={isLight} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 16,
          paddingBottom: Math.max(insets.bottom, 28) + 28,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Navigation Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.back();
            }}
            accessibilityLabel="Geri"
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isLight ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.10)',
              borderWidth: 1,
              borderColor: glassCardBorder,
            }}
          >
            <ArrowLeft size={18} color={primaryTextColor} />
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ZText
              weight="extrabold"
              style={{ fontSize: 18, letterSpacing: -0.4, color: primaryTextColor }}
            >
              travel
            </ZText>
            <Plane size={16} color="#34D399" />
          </View>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.push(`/group/${group.id}` as never);
            }}
            accessibilityLabel="Grup Ayarları"
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isLight ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.10)',
              borderWidth: 1,
              borderColor: glassCardBorder,
            }}
          >
            <Settings size={17} color={primaryTextColor} />
          </Pressable>
        </View>

        {/* Airy Centered Destination Hero */}
        <View style={{ alignItems: 'center', marginTop: 18, marginBottom: 22, gap: 6 }}>
          <ZText
            weight="extrabold"
            style={{
              fontSize: 28,
              lineHeight: 34,
              color: accentMintColor,
              textAlign: 'center',
              letterSpacing: -0.5,
            }}
            numberOfLines={2}
          >
            {group.name}
          </ZText>
          <ZText
            weight="semibold"
            style={{ fontSize: 13, color: isLight ? '#475569' : '#CBD5E1', textAlign: 'center' }}
          >
            {group.dateRange
              ? `${group.dateRange.from}${group.dateRange.to ? ` – ${group.dateRange.to}` : ''}`
              : 'Aktif Gezi'}
            {'  ·  '}Düzce, Türkiye
          </ZText>
        </View>

        {/* Two Separated Translucent Glass Cards */}
        <View style={{ gap: 14 }}>
          {/* Card 1: Stay, Weather & Budget */}
          <View
            style={{
              borderRadius: 26,
              padding: 18,
              gap: 14,
              backgroundColor: glassCardBg,
              borderWidth: 1,
              borderColor: glassCardBorder,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Building2 size={17} color="#34D399" />
                <ZText
                  weight="bold"
                  style={{ fontSize: 14, color: primaryTextColor, flex: 1 }}
                  numberOfLines={1}
                >
                  {group.description || 'Ortak Gezi Konaklama'}
                </ZText>
              </View>
              <AnimatedAvatarGroup
                members={group.members}
                max={4}
                size="sm"
                ringColor={isLight ? '#FFFFFF' : '#16163B'}
              />
            </View>

            {/* 2-Column Stay & Weather Strip */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1, gap: 10 }}>
                <View style={{ gap: 2 }}>
                  <ZText weight="medium" style={{ fontSize: 11, color: subLabelColor }}>
                    Giriş
                  </ZText>
                  <ZText weight="extrabold" style={{ fontSize: 14, color: primaryTextColor }}>
                    {group.dateRange?.from ?? '12 Ara'} · 14:00
                  </ZText>
                </View>
                <View style={{ gap: 2 }}>
                  <ZText weight="medium" style={{ fontSize: 11, color: subLabelColor }}>
                    Çıkış
                  </ZText>
                  <ZText weight="extrabold" style={{ fontSize: 14, color: primaryTextColor }}>
                    {group.dateRange?.to ?? '14 Ara'} · 12:00
                  </ZText>
                </View>
              </View>

              <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sun size={20} color="#FBBF24" />
                  <ZText weight="extrabold" style={{ fontSize: 20, color: primaryTextColor }}>
                    21°C
                  </ZText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <ZText weight="bold" style={{ fontSize: 11, color: accentMintColor }}>
                    Geziye Uygun
                  </ZText>
                  <ZText weight="semibold" style={{ fontSize: 13, color: subLabelColor }}>
                    Bugün · 21° / 18°
                  </ZText>
                </View>
              </View>
            </View>

            {/* Budget Progress Footer */}
            <View
              style={{
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: glassCardBorder,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <View>
                  <ZText weight="medium" style={{ fontSize: 10, color: subLabelColor }}>
                    HARCANAN / BÜTÇE
                  </ZText>
                  <ZText weight="extrabold" tabular style={{ fontSize: 15, color: '#10B981' }}>
                    {formatMinorUnits(totalSpendMinor, group.currency, 'tr-TR')}
                    {group.budgetMinor
                      ? ` / ${formatMinorUnits(group.budgetMinor, group.currency, 'tr-TR')}`
                      : ''}
                  </ZText>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ZText weight="medium" style={{ fontSize: 10, color: subLabelColor }}>
                    KİŞİ BAŞI PAY
                  </ZText>
                  <ZText
                    weight="extrabold"
                    tabular
                    style={{ fontSize: 15, color: primaryTextColor }}
                  >
                    {formatMinorUnits(perPersonSpentMinor, group.currency, 'tr-TR')}
                  </ZText>
                </View>
              </View>

              <View
                style={{
                  height: 6,
                  borderRadius: 999,
                  overflow: 'hidden',
                  backgroundColor: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.12)',
                }}
              >
                <View
                  style={{
                    width: `${budgetPct}%`,
                    height: '100%',
                    borderRadius: 999,
                    backgroundColor: budgetPct > 90 ? '#FB7185' : '#10B981',
                  }}
                />
              </View>
            </View>
          </View>

          {/* Card 2: Boarding-Pass Ticket & Offline Mode */}
          <View
            style={{
              borderRadius: 26,
              padding: 18,
              gap: 12,
              backgroundColor: ticketCardBg,
              borderWidth: 1,
              borderColor: glassCardBorder,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ gap: 2 }}>
                <ZText weight="bold" style={{ fontSize: 11, color: accentMintColor }}>
                  GEZİ PASAPORTU
                </ZText>
                <ZText weight="extrabold" style={{ fontSize: 17, color: primaryTextColor }}>
                  {group.inviteCode}
                </ZText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <ZText weight="bold" style={{ fontSize: 12, color: primaryTextColor }}>
                  {group.members.length} Yolcu
                </ZText>
                <ZText weight="medium" style={{ fontSize: 11, color: subLabelColor }}>
                  {groupStops.length} rota durağı
                </ZText>
              </View>
            </View>

            <BoardingBarcode seed={`${group.id}${group.inviteCode}`} isLight={isLight} />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <HardDriveDownload size={14} color="#10B981" />
                <ZText weight="semibold" style={{ fontSize: 12, color: primaryTextColor }}>
                  Offline Gezi Planı
                </ZText>
              </View>
              <Switch
                isSelected={offlineReady}
                onSelectedChange={(val) => {
                  triggerLightHaptic();
                  setOfflineReady(val);
                  showToast(
                    val
                      ? 'Gezi planı ve harita çevrimdışı için hazırlandı'
                      : 'Çevrimdışı önbellek duraklatıldı',
                    'info',
                  );
                }}
              />
            </View>
          </View>
        </View>

        {/* Generous Breathing Room Before Action Buttons & HeroUI Tabs */}
        <View style={{ marginTop: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Button
              variant="secondary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => router.push('/scan')}
            >
              <Camera size={14} color="#10B981" />
              <Button.Label numberOfLines={1}>Fiş Tara</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => openSheet({ type: 'add-expense', defaultGroupId: group.id })}
            >
              <Wallet size={14} color="#10B981" />
              <Button.Label numberOfLines={1}>Harcama</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => router.push('/memories')}
            >
              <MapPin size={14} color="#38BDF8" />
              <Button.Label numberOfLines={1}>Anılarım</Button.Label>
            </Button>
          </View>

          <Tabs
            value={dockTab}
            onValueChange={(val) => {
              triggerLightHaptic();
              setDockTab(val as TravelDockTab);
            }}
            variant="primary"
          >
            <Tabs.List style={{ width: '100%' }}>
              <Tabs.Indicator />
              <Tabs.Trigger value="route" className="flex-1">
                <Compass size={13} color={dockTab === 'route' ? '#10B981' : subLabelColor} />
                <Tabs.Label>Rota</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="map" className="flex-1">
                <MapIcon size={13} color={dockTab === 'map' ? '#10B981' : subLabelColor} />
                <Tabs.Label>Harita</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="memories" className="flex-1">
                <Camera size={13} color={dockTab === 'memories' ? '#10B981' : subLabelColor} />
                <Tabs.Label>Anılar</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger value="crew" className="flex-1">
                <Users size={13} color={dockTab === 'crew' ? '#10B981' : subLabelColor} />
                <Tabs.Label>Ekip</Tabs.Label>
              </Tabs.Trigger>
            </Tabs.List>
          </Tabs>
        </View>

        {/* Active Tab Body */}
        <View style={{ marginTop: 16 }}>
          {dockTab === 'route' ? (
            <View style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <ZText weight="extrabold" style={{ fontSize: 16, color: primaryTextColor }}>
                  Günlük Rota ({visibleStops.length})
                </ZText>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => openSheet({ type: 'extract-place', defaultGroupId: group.id })}
                >
                  <Plus size={13} color="#10B981" />
                  <Button.Label>Durak Ekle</Button.Label>
                </Button>
              </View>

              {dayNumbers.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {(['all', ...dayNumbers] as const).map((day) => {
                      const active = dayFilter === day;
                      return (
                        <Pressable
                          key={`td-${day}`}
                          onPress={() => {
                            triggerLightHaptic();
                            setDayFilter(day);
                          }}
                          style={{
                            paddingHorizontal: 14,
                            paddingVertical: 7,
                            borderRadius: 999,
                            borderWidth: 1,
                            backgroundColor: active
                              ? '#10B981'
                              : isLight
                                ? '#FFFFFF'
                                : 'rgba(255,255,255,0.06)',
                            borderColor: active ? '#10B981' : glassCardBorder,
                          }}
                        >
                          <ZText
                            weight="bold"
                            style={{
                              fontSize: 12,
                              color: active ? '#03150E' : primaryTextColor,
                            }}
                          >
                            {day === 'all' ? 'Tüm Günler' : `Gün ${day}`}
                          </ZText>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              ) : null}

              {visibleStops.length === 0 ? (
                <EmptyStateCard
                  variant="search"
                  title="Bu gezide henüz rota durağı yok"
                  description="Kaydettiğin mekanları veya yeni bir durağı ekleyip günlük gezi planını başlat."
                  actionLabel="Durak Ekle"
                  onAction={() => openSheet({ type: 'extract-place', defaultGroupId: group.id })}
                />
              ) : (
                <View style={{ gap: 10 }}>
                  {visibleStops.map((stop, idx) => (
                    <View
                      key={stop.id}
                      style={{
                        borderRadius: 22,
                        padding: 14,
                        gap: 10,
                        backgroundColor: glassCardBg,
                        borderWidth: 1,
                        borderColor: glassCardBorder,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            toggleTripStopCompleted(group.id, stop.id);
                          }}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
                        >
                          <View
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 999,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderWidth: 1.5,
                              backgroundColor: stop.isCompleted
                                ? '#10B981'
                                : 'rgba(16, 185, 129, 0.14)',
                              borderColor: '#10B981',
                            }}
                          >
                            {stop.isCompleted ? (
                              <CheckCircle2 size={16} color="#03150E" />
                            ) : (
                              <ZText weight="extrabold" style={{ fontSize: 13, color: '#10B981' }}>
                                {idx + 1}
                              </ZText>
                            )}
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <ZText
                              weight="bold"
                              style={{
                                fontSize: 14,
                                color: primaryTextColor,
                                textDecorationLine: stop.isCompleted ? 'line-through' : 'none',
                              }}
                              numberOfLines={1}
                            >
                              {stop.title}
                            </ZText>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                              <Clock size={11} color={subLabelColor} />
                              <ZText weight="medium" style={{ fontSize: 11, color: subLabelColor }}>
                                Gün {stop.dayNumber} · {stop.timeLabel} · ~
                                {formatMinorUnits(stop.estimatedCostMinor, 'TRY', 'tr-TR')}
                              </ZText>
                            </View>
                          </View>
                        </Pressable>

                        {!stop.linkedExpenseId ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onPress={() => {
                              triggerSuccessHaptic();
                              convertTripStopToExpense(group.id, stop.id);
                              showToast(`${stop.title} grup harcamasına dönüştürüldü`, 'success');
                            }}
                          >
                            <Receipt size={12} color="#10B981" />
                            <Button.Label>Kasaya İşle</Button.Label>
                          </Button>
                        ) : (
                          <Chip
                            variant="soft"
                            color="success"
                            size="sm"
                            onPress={() => {
                              triggerLightHaptic();
                              revertTripStopExpense(group.id, stop.id);
                              showToast(`${stop.title} kasadan geri alındı`, 'info');
                            }}
                          >
                            <Undo2 size={12} color="#10B981" />
                            <Chip.Label>Kasada · Geri Al</Chip.Label>
                          </Chip>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {nearbyCandidates.length > 0 ? (
                <View style={{ gap: 10, paddingTop: 6 }}>
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 11,
                      color: subLabelColor,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                    }}
                  >
                    Yakındaki Kayıtlı Mekanlardan Ekle
                  </ZText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      {nearbyCandidates.slice(0, 6).map((pl) => (
                        <View
                          key={`near-${pl.id}`}
                          style={{
                            width: 176,
                            borderRadius: 20,
                            padding: 12,
                            gap: 8,
                            backgroundColor: glassCardBg,
                            borderWidth: 1,
                            borderColor: glassCardBorder,
                          }}
                        >
                          <ZText
                            weight="bold"
                            style={{ fontSize: 13, color: primaryTextColor }}
                            numberOfLines={1}
                          >
                            {pl.title}
                          </ZText>
                          <ZText
                            weight="medium"
                            style={{ fontSize: 11, color: subLabelColor }}
                            numberOfLines={1}
                          >
                            {pl.city} · {pl.neighborhood}
                          </ZText>
                          <Button
                            variant="secondary"
                            size="sm"
                            onPress={() => {
                              triggerSuccessHaptic();
                              addSavedPlaceToGroupTrip(pl.id, group.id, 1);
                              showToast(`${pl.title} rotaya eklendi`, 'success');
                            }}
                          >
                            <Button.Label>+ Rotaya Ekle</Button.Label>
                          </Button>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : null}
            </View>
          ) : null}

          {dockTab === 'map' ? (
            <View style={{ gap: 12 }}>
              <ZText weight="extrabold" style={{ fontSize: 16, color: primaryTextColor }}>
                Canlı Gezi &amp; Anı Haritası
              </ZText>
              <ZelroVectorMap
                places={places}
                friends={[]}
                routeStops={visibleStops.map((s) => ({
                  id: s.id,
                  title: s.title,
                  latitude: s.latitude,
                  longitude: s.longitude,
                  category: s.category,
                  dayNumber: s.dayNumber,
                }))}
                memoryPins={memoryPins}
                center={mapCenter}
                zoom={12}
                height={360}
                defaultMapStyle="dark"
              />
            </View>
          ) : null}

          {dockTab === 'memories' ? (
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <ZText weight="extrabold" style={{ fontSize: 16, color: primaryTextColor }}>
                  Gezi Anıları ({groupMemories.length})
                </ZText>
                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => openSheet({ type: 'add-memory', defaultGroupId: group.id })}
                >
                  <ImagePlus size={13} color="#03150E" />
                  <Button.Label>Anı Ekle</Button.Label>
                </Button>
              </View>
              <GroupMemoriesWall groupId={group.id} defaultGroupId={group.id} />
            </View>
          ) : null}

          {dockTab === 'crew' ? (
            <View style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <ZText weight="extrabold" style={{ fontSize: 16, color: primaryTextColor }}>
                  Gezi Ekibi ({group.members.length})
                </ZText>
                <Chip variant="soft" color={myBalanceMinor >= 0 ? 'success' : 'danger'} size="sm">
                  <Chip.Label>
                    <CurrencyText
                      amountMinor={myBalanceMinor}
                      currency={group.currency}
                      showSign
                      weight="extrabold"
                      style={{ fontSize: 12 }}
                    />
                  </Chip.Label>
                </Chip>
              </View>

              <ListGroup
                style={{
                  borderRadius: 24,
                  backgroundColor: glassCardBg,
                  borderWidth: 1,
                  borderColor: glassCardBorder,
                  overflow: 'hidden',
                }}
              >
                {group.members.map((m, idx) => (
                  <React.Fragment key={m.userId}>
                    {idx > 0 ? <Separator style={{ marginHorizontal: 16 }} /> : null}
                    <ListGroup.Item
                      onPress={() =>
                        router.push({ pathname: '/user/[id]', params: { id: m.userId } })
                      }
                      style={{ paddingVertical: 12, paddingHorizontal: 16, gap: 12 }}
                    >
                      <ListGroup.ItemPrefix>
                        <MemberAvatarCircle member={m} size="md" />
                      </ListGroup.ItemPrefix>
                      <ListGroup.ItemContent style={{ gap: 2 }}>
                        <ZText weight="bold" style={{ fontSize: 13, color: primaryTextColor }}>
                          {m.firstName} {m.lastName}
                        </ZText>
                        <ZText weight="medium" style={{ fontSize: 11, color: subLabelColor }}>
                          @{m.username} · {m.publicId}
                        </ZText>
                      </ListGroup.ItemContent>
                      <ListGroup.ItemSuffix>
                        <Chip
                          variant="soft"
                          color={m.role === 'owner' ? 'accent' : 'default'}
                          size="sm"
                        >
                          <Chip.Label>{m.role === 'owner' ? 'Kaptan' : 'Yolcu'}</Chip.Label>
                        </Chip>
                      </ListGroup.ItemSuffix>
                    </ListGroup.Item>
                  </React.Fragment>
                ))}
              </ListGroup>

              {invitableFriends.length > 0 ? (
                <View
                  style={{
                    borderRadius: 22,
                    padding: 14,
                    gap: 10,
                    backgroundColor: glassCardBg,
                    borderWidth: 1,
                    borderColor: glassCardBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <UserPlus size={14} color="#10B981" />
                    <ZText weight="bold" style={{ fontSize: 13, color: primaryTextColor }}>
                      Arkadaşlarından Davet Et
                    </ZText>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {invitableFriends.map((f) => (
                        <Button
                          key={`tinv-${f.userId}`}
                          variant="secondary"
                          size="sm"
                          onPress={() => {
                            triggerSuccessHaptic();
                            inviteFriendToGroup(group.id, f.userId);
                            showToast(`${f.firstName} gezi ekibine eklendi`, 'success');
                          }}
                        >
                          <Plus size={12} color="#10B981" />
                          <Button.Label>{f.firstName}</Button.Label>
                        </Button>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : null}

              {transfers.length > 0 ? (
                <View style={{ gap: 10 }}>
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 11,
                      color: subLabelColor,
                      textTransform: 'uppercase',
                      letterSpacing: 0.6,
                    }}
                  >
                    Sadeleştirilmiş Hesaplaşma
                  </ZText>
                  {transfers.map((tr, idx) => (
                    <DebtTransferCard
                      key={`ttr-${idx}`}
                      transfer={tr}
                      members={group.members}
                      currency={group.currency}
                      onSettle={() => {
                        triggerSuccessHaptic();
                        recordTransferSettlement(group.id, tr);
                        showToast('Hesaplaşma transferi onaylandı', 'success');
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
