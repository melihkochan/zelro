import { router } from 'expo-router';
import { Button, CloseButton } from 'heroui-native';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Compass,
  Receipt,
  RefreshCw,
  Target,
  UserPlus,
  Users,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import {
  useDemoWorkspaceStore,
  type AppNotificationKind,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

type NotifFilter = 'all' | 'finance' | 'group' | 'travel' | 'social';

const FILTER_TABS: Array<{ key: NotifFilter; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'finance', label: 'Finans' },
  { key: 'group', label: 'Gruplar' },
  { key: 'travel', label: 'Gezi' },
  { key: 'social', label: 'Sosyal' },
];

const KIND_ACCENT: Record<AppNotificationKind, string> = {
  finance: '#10B981',
  group: '#38BDF8',
  travel: '#F59E0B',
  social: '#A78BFA',
  subscription: '#EC4899',
  goal: '#34D399',
};

export function NotificationsSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'notifications';
  const [filter, setFilter] = useState<NotifFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'finance') {
      return notifications.filter(
        (n) => n.kind === 'finance' || n.kind === 'subscription' || n.kind === 'goal',
      );
    }
    return notifications.filter((n) => n.kind === filter);
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderIcon = (kind: AppNotificationKind, color: string) => {
    switch (kind) {
      case 'finance':
        return <Receipt size={15} color={color} />;
      case 'group':
        return <Users size={15} color={color} />;
      case 'travel':
        return <Compass size={15} color={color} />;
      case 'social':
        return <UserPlus size={15} color={color} />;
      case 'subscription':
        return <RefreshCw size={15} color={color} />;
      case 'goal':
        return <Target size={15} color={color} />;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View
            className="h-9 w-9 rounded-2xl items-center justify-center"
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.14)' }}
          >
            <Bell size={16} color="#10B981" />
          </View>
          <View>
            <View className="flex-row items-center gap-2">
              <ZText weight="extrabold" className="text-base text-foreground">
                Bildirim Merkezi
              </ZText>
              {unreadCount > 0 ? (
                <View
                  className="rounded-full px-2 py-0.5"
                  style={{ backgroundColor: '#10B981' }}
                >
                  <ZText weight="extrabold" style={{ fontSize: 10, color: '#03150E' }}>
                    {unreadCount} yeni
                  </ZText>
                </View>
              ) : null}
            </View>
            <ZText weight="medium" className="text-[11px] text-muted">
              Zelro Pulse · Finans, grup ve keşif akışı
            </ZText>
          </View>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
          <View className="flex-row items-center gap-1.5">
            {FILTER_TABS.map((t) => {
              const active = filter === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => {
                    triggerLightHaptic();
                    setFilter(t.key);
                  }}
                  className="px-3 py-1.5 rounded-full border"
                  style={{
                    backgroundColor: active
                      ? '#10B981'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255, 255, 255, 0.05)',
                    borderColor: active
                      ? '#10B981'
                      : isLight
                        ? 'rgba(15, 23, 42, 0.10)'
                        : 'rgba(255, 255, 255, 0.10)',
                  }}
                >
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 11,
                      color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                    }}
                  >
                    {t.label}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {unreadCount > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              triggerLightHaptic();
              markAllNotificationsRead();
              showToast('Tüm bildirimler okundu işaretlendi', 'info');
            }}
          >
            <CheckCheck size={14} color="#10B981" />
            <Button.Label>Okundu</Button.Label>
          </Button>
        ) : null}
      </View>

      <ScrollView style={{ maxHeight: 370 }} showsVerticalScrollIndicator={false}>
        <View className="gap-2 pb-2">
          {filtered.length === 0 ? (
            <View className="rounded-2xl bg-surface-secondary border border-border p-5 items-center gap-1.5">
              <Bell size={20} color="#64748B" />
              <ZText weight="bold" className="text-xs text-foreground">
                Henüz yeni bildirim yok
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted text-center">
                Grup, harcama, mekan, hedef veya abonelik eklediğinde tüm akış burada birikir.
              </ZText>
            </View>
          ) : (
            filtered.map((n) => {
              const accent = KIND_ACCENT[n.kind];
              return (
                <SpringPressable
                  key={n.id}
                  onPress={() => {
                    triggerLightHaptic();
                    markNotificationRead(n.id);
                    closeSheet();
                    if (n.route) {
                      if (n.routeParams) {
                        router.push({ pathname: n.route as never, params: n.routeParams });
                      } else {
                        router.push(n.route as never);
                      }
                    }
                  }}
                  className="flex-row items-center gap-3 rounded-2xl border px-3.5 py-3"
                  style={{
                    backgroundColor: !n.read
                      ? isLight
                        ? 'rgba(16, 185, 129, 0.08)'
                        : 'rgba(16, 185, 129, 0.09)'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255, 255, 255, 0.03)',
                    borderColor: !n.read
                      ? 'rgba(16, 185, 129, 0.28)'
                      : isLight
                        ? 'rgba(15, 23, 42, 0.08)'
                        : 'rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <View
                    className="h-9 w-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: `${accent}20` }}
                  >
                    {renderIcon(n.kind, accent)}
                  </View>
                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-row items-center gap-1.5 flex-1">
                        {!n.read ? (
                          <View
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 999,
                              backgroundColor: '#10B981',
                            }}
                          />
                        ) : null}
                        <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                          {n.title}
                        </ZText>
                      </View>
                      <ZText weight="medium" className="text-[10px] text-muted">
                        {n.createdAtLabel}
                      </ZText>
                    </View>
                    <ZText weight="medium" className="text-[11px] text-muted mt-0.5" numberOfLines={2}>
                      {n.body}
                    </ZText>
                  </View>
                  {n.route ? <ChevronRight size={14} color="#64748B" /> : null}
                </SpringPressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </AnimatedSheet>
  );
}
