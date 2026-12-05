import { formatMinorUnits } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Chip } from 'heroui-native';
import {
  ArrowLeft,
  Camera,
  Check,
  LayoutGrid,
  Pin,
  Plane,
  Plus,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import {
  computeGlobalCreditsAndDebts,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

interface WidgetPinButtonProps {
  pinned: boolean;
  onToggle: () => void;
}

function WidgetPinButton({ pinned, onToggle }: WidgetPinButtonProps) {
  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        triggerLightHaptic();
        onToggle();
      }}
      className="flex-row items-center gap-1 rounded-full px-2.5 py-1 border"
      style={{
        backgroundColor: pinned ? '#10B981' : 'rgba(255, 255, 255, 0.08)',
        borderColor: pinned ? '#10B981' : 'rgba(255, 255, 255, 0.14)',
      }}
    >
      {pinned ? <Check size={10} color="#03150E" /> : <Pin size={10} color="#CBD5E1" />}
      <ZText
        weight="extrabold"
        style={{ fontSize: 10, color: pinned ? '#03150E' : '#E2E8F0' }}
      >
        {pinned ? 'Sabitlendi' : 'Sabitle'}
      </ZText>
    </Pressable>
  );
}

export default function WidgetsStudioScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const insets = useSafeAreaInsets();

  const {
    currentUserId,
    groups,
    subscriptions,
    tripStops,
    netWorthMinor,
    pinnedWidgetIds,
    togglePinnedWidget,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const { totalCreditMinor, totalDebtMinor, netMinor } = computeGlobalCreditsAndDebts(
    groups,
    currentUserId,
  );
  const effectiveAssetMinor = netWorthMinor + netMinor;
  const nextSub = subscriptions.find((s) => s.active);
  const activeTrip = groups.find((g) => g.type === 'trip');
  const tripStopsCount = activeTrip
    ? tripStops.filter((s) => s.groupId === activeTrip.id).length
    : 0;
  const recentExpenses = groups
    .flatMap((g) => g.expenses.map((e) => ({ ...e, groupName: g.name })))
    .slice(0, 2);

  const handleToggle = (id: string, title: string) => {
    const wasPinned = pinnedWidgetIds.includes(id);
    togglePinnedWidget(id);
    showToast(
      wasPinned ? `${title} ana ekrandan kaldırıldı` : `${title} ana ekrana sabitlendi`,
      'info',
    );
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
        contentContainerClassName="px-4 pb-12 gap-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5 flex-1">
            <SpringPressable
              onPress={() => router.back()}
              accessibilityLabel="Geri"
              className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center"
            >
              <ArrowLeft size={16} color={isLight ? '#0F172A' : '#E2E8F0'} />
            </SpringPressable>
            <View>
              <ZText weight="extrabold" className="text-xl text-foreground tracking-tight">
                Zelro Widgets
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Ana ekranına sabitleyebileceğin canlı cam widget’lar
              </ZText>
            </View>
          </View>
          <Chip variant="soft" color="accent" size="sm">
            <LayoutGrid size={11} color="#10B981" />
            <Chip.Label>{pinnedWidgetIds.length} sabit</Chip.Label>
          </Chip>
        </View>

        {/* 1. Toplam Varlık (2x1 Wide Glass Widget) */}
        <SpringPressable onPress={() => router.push('/analytics')}>
          <LinearGradient
            colors={['#0A241A', '#0D1319', '#090B0E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 28,
              padding: 18,
              borderWidth: 1,
              borderColor: 'rgba(52, 211, 153, 0.25)',
              gap: 10,
            }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Wallet size={14} color="#34D399" />
                <ZText weight="bold" style={{ fontSize: 11, color: '#94A3B8' }}>
                  TOPLAM VARLIK · ZELRO
                </ZText>
              </View>
              <WidgetPinButton
                pinned={pinnedWidgetIds.includes('net-worth')}
                onToggle={() => handleToggle('net-worth', 'Toplam Varlık')}
              />
            </View>
            <ZText weight="extrabold" tabular style={{ fontSize: 28, color: '#FFFFFF' }}>
              {formatMinorUnits(effectiveAssetMinor, 'TRY', 'tr-TR')}
            </ZText>
            <ZText weight="medium" style={{ fontSize: 11, color: '#6EE7B7' }}>
              {groups.length} aktif çalışma alanı · Dokun ve Analizi aç →
            </ZText>
          </LinearGradient>
        </SpringPressable>

        {/* 2. Square Pair: Yaklaşan Abonelik + Grup Borcu */}
        <View className="flex-row gap-3">
          <SpringPressable
            onPress={() => router.push({ pathname: '/analytics', params: { tab: 'subs' } })}
            className="flex-1 rounded-3xl p-4 border justify-between gap-3"
            style={{
              backgroundColor: '#0E1218',
              borderColor: 'rgba(167, 139, 250, 0.28)',
              minHeight: 146,
            }}
          >
            <View className="flex-row items-center justify-between">
              <RefreshCw size={15} color="#A78BFA" />
              <WidgetPinButton
                pinned={pinnedWidgetIds.includes('upcoming-sub')}
                onToggle={() => handleToggle('upcoming-sub', 'Yaklaşan Abonelik')}
              />
            </View>
            <View className="gap-0.5">
              <ZText weight="bold" style={{ fontSize: 10, color: '#94A3B8' }}>
                YAKLAŞAN ABONELİK
              </ZText>
              <ZText weight="extrabold" style={{ fontSize: 15, color: '#FFFFFF' }} numberOfLines={1}>
                {nextSub ? nextSub.name : 'Takip Boş'}
              </ZText>
              <ZText weight="bold" tabular style={{ fontSize: 13, color: '#A78BFA' }}>
                {nextSub
                  ? `${formatMinorUnits(nextSub.amountMinor, nextSub.currency, 'tr-TR')} · ${nextSub.dueLabel}`
                  : '+ Abonelik ekle'}
              </ZText>
            </View>
          </SpringPressable>

          <SpringPressable
            onPress={() => router.push('/(tabs)/groups')}
            className="flex-1 rounded-3xl p-4 border justify-between gap-3"
            style={{
              backgroundColor: '#0E1218',
              borderColor: 'rgba(56, 189, 248, 0.28)',
              minHeight: 146,
            }}
          >
            <View className="flex-row items-center justify-between">
              <Users size={15} color="#38BDF8" />
              <WidgetPinButton
                pinned={pinnedWidgetIds.includes('group-debt')}
                onToggle={() => handleToggle('group-debt', 'Grup Borcu')}
              />
            </View>
            <View className="gap-0.5">
              <ZText weight="bold" style={{ fontSize: 10, color: '#94A3B8' }}>
                GRUP DENGESİ
              </ZText>
              <ZText weight="extrabold" tabular style={{ fontSize: 14, color: '#34D399' }}>
                +{formatMinorUnits(totalCreditMinor, 'TRY', 'tr-TR')}
              </ZText>
              <ZText weight="bold" tabular style={{ fontSize: 13, color: '#FB7185' }}>
                -{formatMinorUnits(totalDebtMinor, 'TRY', 'tr-TR')}
              </ZText>
            </View>
          </SpringPressable>
        </View>

        {/* 3. Gezi Geri Sayımı Widget */}
        <SpringPressable
          onPress={() => {
            if (activeTrip) {
              router.push(`/trip/${activeTrip.id}` as never);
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
              borderRadius: 28,
              padding: 18,
              borderWidth: 1,
              borderColor: 'rgba(56, 189, 248, 0.28)',
              gap: 8,
            }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Plane size={14} color="#34D399" />
                <ZText weight="bold" style={{ fontSize: 11, color: '#94A3B8' }}>
                  GEZİ GERİ SAYIMI · TRAVEL MODE
                </ZText>
              </View>
              <WidgetPinButton
                pinned={pinnedWidgetIds.includes('trip-countdown')}
                onToggle={() => handleToggle('trip-countdown', 'Gezi Geri Sayımı')}
              />
            </View>
            <ZText weight="extrabold" style={{ fontSize: 18, color: '#FFFFFF' }}>
              {activeTrip ? activeTrip.name : 'Henüz Gezi Planlanmadı'}
            </ZText>
            <ZText weight="semibold" style={{ fontSize: 12, color: '#6EE7B7' }}>
              {activeTrip
                ? `${activeTrip.members.length} yolcu · ${tripStopsCount} rota durağı · Travel Mode’u Aç →`
                : 'Yeni gezi oluşturup boarding pass’ini başlat →'}
            </ZText>
          </LinearGradient>
        </SpringPressable>

        {/* 4. Son Harcamalar & Fiş Tara Widget */}
        <View
          className="rounded-3xl p-4 border gap-3"
          style={{
            backgroundColor: '#0E1218',
            borderColor: 'rgba(255, 255, 255, 0.12)',
          }}
        >
          <View className="flex-row items-center justify-between">
            <ZText weight="bold" style={{ fontSize: 11, color: '#94A3B8' }}>
              SON HARCAMALAR &amp; HIZLI EKLE
            </ZText>
            <WidgetPinButton
              pinned={pinnedWidgetIds.includes('recent-expenses')}
              onToggle={() => handleToggle('recent-expenses', 'Son Harcamalar')}
            />
          </View>

          {recentExpenses.length === 0 ? (
            <ZText weight="medium" style={{ fontSize: 12, color: '#64748B' }}>
              Henüz işlem yok — aşağıdaki kısayollarla anında ekle.
            </ZText>
          ) : (
            <View className="gap-2">
              {recentExpenses.map((e) => (
                <View key={`wexp-${e.id}`} className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <ZText weight="bold" style={{ fontSize: 13, color: '#FFFFFF' }} numberOfLines={1}>
                      {e.title}
                    </ZText>
                    <ZText weight="medium" style={{ fontSize: 10, color: '#94A3B8' }}>
                      {e.groupName}
                    </ZText>
                  </View>
                  <ZText weight="extrabold" tabular style={{ fontSize: 13, color: '#FB7185' }}>
                    -{formatMinorUnits(e.amountMinor, e.currency, 'tr-TR')}
                  </ZText>
                </View>
              ))}
            </View>
          )}

          <View className="flex-row gap-2 pt-1">
            <SpringPressable
              onPress={() => router.push('/scan')}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-2.5"
              style={{ backgroundColor: '#10B981' }}
            >
              <Camera size={14} color="#03150E" />
              <ZText weight="extrabold" style={{ fontSize: 12, color: '#03150E' }}>
                Fiş Tara
              </ZText>
            </SpringPressable>
            <SpringPressable
              onPress={() => openSheet({ type: 'add-expense' })}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-2.5 border"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderColor: 'rgba(255, 255, 255, 0.14)',
              }}
            >
              <Plus size={14} color="#FFFFFF" />
              <ZText weight="extrabold" style={{ fontSize: 12, color: '#FFFFFF' }}>
                Harcama Ekle
              </ZText>
            </SpringPressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
