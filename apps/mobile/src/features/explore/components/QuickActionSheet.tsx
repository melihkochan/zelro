import { CloseButton } from 'heroui-native';
import { router } from 'expo-router';
import {
  ImagePlus,
  MapPin,
  Plane,
  QrCode,
  Receipt,
  RefreshCw,
  Sparkles,
  Target,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

interface QuickTileDef {
  id: string;
  label: string;
  renderIcon: () => React.ReactNode;
  onPress: () => void;
}

export function QuickActionSheet() {
  const { activeSheet, closeSheet, openSheet, groups } = useDemoWorkspaceStore();
  const isOpen = activeSheet?.type === 'quick-actions';
  const activeTrip = groups.find((g) => g.type === 'trip');

  const rowOne: QuickTileDef[] = [
    {
      id: 'scan',
      label: 'Fiş Tara',
      renderIcon: () => <Receipt size={20} color="#34D399" />,
      onPress: () => {
        closeSheet();
        router.push('/scan');
      },
    },
    {
      id: 'expense',
      label: 'Harcama',
      renderIcon: () => <Wallet size={20} color="#34D399" />,
      onPress: () => openSheet({ type: 'add-expense' }),
    },
    {
      id: 'create-group',
      label: 'Grup Oluştur',
      renderIcon: () => <Users size={20} color="#34D399" />,
      onPress: () => openSheet({ type: 'create-group', defaultType: 'friends' }),
    },
  ];

  const rowTwo: QuickTileDef[] = [
    {
      id: 'place',
      label: 'Mekan Ekle',
      renderIcon: () => <MapPin size={20} color="#34D399" />,
      onPress: () => openSheet({ type: 'extract-place' }),
    },
    {
      id: 'memory',
      label: 'Anı Ekle',
      renderIcon: () => <ImagePlus size={20} color="#34D399" />,
      onPress: () => openSheet({ type: 'add-memory' }),
    },
    {
      id: 'subs',
      label: 'Abonelik',
      renderIcon: () => <RefreshCw size={20} color="#34D399" />,
      onPress: () => {
        closeSheet();
        router.push({ pathname: '/analytics', params: { tab: 'subs' } });
      },
    },
  ];

  const renderTile = (tile: QuickTileDef) => (
    <SpringPressable
      key={tile.id}
      onPress={() => {
        triggerLightHaptic();
        tile.onPress();
      }}
      className="flex-1 rounded-2xl border items-center justify-center py-4 px-2 gap-2"
      style={{
        backgroundColor: 'rgba(16, 185, 129, 0.07)',
        borderColor: 'rgba(52, 211, 153, 0.16)',
      }}
    >
      {tile.renderIcon()}
      <ZText
        weight="semibold"
        className="text-[11px] text-foreground text-center"
        numberOfLines={1}
      >
        {tile.label}
      </ZText>
    </SpringPressable>
  );

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      <View className="flex-row items-center justify-between">
        <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
          Yeni işlem oluştur
        </ZText>
        <CloseButton onPress={closeSheet} />
      </View>

      {/* 3x2 Compact Obsidian-Emerald Bento Grid */}
      <View className="gap-2.5">
        <View className="flex-row gap-2.5">{rowOne.map(renderTile)}</View>
        <View className="flex-row gap-2.5">{rowTwo.map(renderTile)}</View>
      </View>

      {/* Slim QR, Friend, Zelro AI & Goal Utility Strips */}
      <View className="gap-2 pt-1">
        <View className="flex-row gap-2.5">
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'join-group' });
            }}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-surface-secondary border border-border py-2.5 px-3"
          >
            <QrCode size={15} color="#34D399" />
            <ZText weight="semibold" className="text-xs text-foreground" numberOfLines={1}>
              QR Okut / Katıl
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'add-friend' });
            }}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-surface-secondary border border-border py-2.5 px-3"
          >
            <UserPlus size={15} color="#34D399" />
            <ZText weight="semibold" className="text-xs text-foreground" numberOfLines={1}>
              Arkadaş Ekle
            </ZText>
          </SpringPressable>
        </View>

        <View className="flex-row gap-2">
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              closeSheet();
              router.push('/ai');
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-surface-secondary border border-border py-2.5 px-2"
          >
            <Sparkles size={14} color="#10B981" />
            <ZText weight="semibold" className="text-[11px] text-foreground" numberOfLines={1}>
              Zelro AI
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              if (activeTrip) {
                closeSheet();
                router.push(`/trip/${activeTrip.id}` as never);
              } else {
                openSheet({ type: 'create-group', defaultType: 'trip' });
              }
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-surface-secondary border border-border py-2.5 px-2"
          >
            <Plane size={14} color="#38BDF8" />
            <ZText weight="semibold" className="text-[11px] text-foreground" numberOfLines={1}>
              Travel Mode
            </ZText>
          </SpringPressable>

          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              closeSheet();
              router.push({ pathname: '/analytics', params: { tab: 'goals' } });
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-surface-secondary border border-border py-2.5 px-2"
          >
            <Target size={14} color="#F59E0B" />
            <ZText weight="semibold" className="text-[11px] text-foreground" numberOfLines={1}>
              Hedef Kur
            </ZText>
          </SpringPressable>
        </View>
      </View>
    </AnimatedSheet>
  );
}
