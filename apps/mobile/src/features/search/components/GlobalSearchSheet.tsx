import { formatMinorUnits } from '@zelro/shared';
import { router } from 'expo-router';
import { CloseButton, InputGroup } from 'heroui-native';
import {
  Camera,
  ChevronRight,
  Coins,
  Compass,
  FolderHeart,
  LayoutGrid,
  MapPin,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  User,
  Users,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { normalizeForCoordMatch } from '@/features/explore/components/turkish-coords';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

type SearchScope =
  | 'all'
  | 'groups'
  | 'places'
  | 'expenses'
  | 'goals'
  | 'subs'
  | 'friends'
  | 'memories';

const SCOPE_CHIPS: Array<{ key: SearchScope; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'groups', label: 'Gruplar' },
  { key: 'places', label: 'Mekanlar' },
  { key: 'expenses', label: 'Harcamalar' },
  { key: 'goals', label: 'Hedefler' },
  { key: 'subs', label: 'Abonelik' },
  { key: 'friends', label: 'Kişiler' },
  { key: 'memories', label: 'Anılar' },
];

interface SearchResultItem {
  id: string;
  scope: Exclude<SearchScope, 'all'>;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
  onPress: () => void;
}

export function GlobalSearchSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    currentUserId,
    groups,
    places,
    placeCollections,
    knownUsers,
    friendRelations,
    memories,
    subscriptions,
    savingsGoals,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'global-search';
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');

  const normQuery = normalizeForCoordMatch(query.trim());

  const results = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    const matches = (haystack: string) =>
      !normQuery || normalizeForCoordMatch(haystack).includes(normQuery);

    const navigateAndClose = (
      pathname: string,
      params?: Record<string, string>,
    ) => {
      triggerLightHaptic();
      closeSheet();
      if (params) {
        router.push({ pathname: pathname as never, params });
      } else {
        router.push(pathname as never);
      }
    };

    if (scope === 'all' || scope === 'groups') {
      for (const g of groups) {
        if (matches(`${g.name} ${g.type} ${g.inviteCode}`)) {
          items.push({
            id: `grp-${g.id}`,
            scope: 'groups',
            badge: g.type === 'trip' ? 'Gezi' : 'Grup',
            title: g.name,
            subtitle: `${g.members.length} üye · ${g.expenses.length} harcama · ${g.inviteCode}`,
            accentColor: '#10B981',
            onPress: () =>
              navigateAndClose(
                g.type === 'trip' ? `/trip/${g.id}` : `/group/${g.id}`,
              ),
          });
        }
      }
    }

    if (scope === 'all' || scope === 'expenses') {
      for (const g of groups) {
        for (const exp of g.expenses) {
          if (matches(`${exp.title} ${exp.categoryName} ${g.name}`)) {
            items.push({
              id: `exp-${exp.id}`,
              scope: 'expenses',
              badge: exp.categoryName,
              title: exp.title,
              subtitle: `${g.name} · ${formatMinorUnits(exp.amountMinor, exp.currency)}`,
              accentColor: '#F59E0B',
              onPress: () => navigateAndClose(`/group/${g.id}`),
            });
          }
        }
      }
    }

    if (scope === 'all' || scope === 'places') {
      for (const p of places) {
        if (matches(`${p.title} ${p.city} ${p.neighborhood} ${p.category}`)) {
          items.push({
            id: `plc-${p.id}`,
            scope: 'places',
            badge: p.city,
            title: p.title,
            subtitle: `${p.neighborhood} · ~${formatMinorUnits(p.estimatedCostMinor, p.currency)}`,
            accentColor: '#38BDF8',
            onPress: () => navigateAndClose(`/place/${p.id}`),
          });
        }
      }
      for (const col of placeCollections) {
        if (normQuery && matches(`${col.name} koleksiyon`)) {
          const count = places.filter((p) => p.collectionIds?.includes(col.id)).length;
          items.push({
            id: `col-${col.id}`,
            scope: 'places',
            badge: 'Koleksiyon',
            title: `${col.emoji} ${col.name}`,
            subtitle: `${count} kayıtlı mekan`,
            accentColor: col.accentColor,
            onPress: () => navigateAndClose('/(tabs)/explore'),
          });
        }
      }
    }

    if (scope === 'all' || scope === 'goals') {
      for (const goal of savingsGoals) {
        if (matches(`${goal.title} ${goal.category}`)) {
          items.push({
            id: `goal-${goal.id}`,
            scope: 'goals',
            badge: 'Hedef',
            title: goal.title,
            subtitle: `${formatMinorUnits(goal.savedMinor, 'TRY')} / ${formatMinorUnits(goal.targetMinor, 'TRY')}`,
            accentColor: goal.accentColor,
            onPress: () => navigateAndClose('/analytics', { tab: 'goals' }),
          });
        }
      }
    }

    if (scope === 'all' || scope === 'subs') {
      for (const sub of subscriptions) {
        if (matches(`${sub.name} ${sub.category ?? ''} ${sub.dueLabel}`)) {
          items.push({
            id: `sub-${sub.id}`,
            scope: 'subs',
            badge: 'Abonelik',
            title: sub.name,
            subtitle: `${formatMinorUnits(sub.amountMinor, sub.currency)} · ${sub.dueLabel}`,
            accentColor: '#A78BFA',
            onPress: () => navigateAndClose('/analytics', { tab: 'subs' }),
          });
        }
      }
    }

    if (scope === 'all' || scope === 'friends') {
      for (const u of knownUsers) {
        if (u.userId === currentUserId) continue;
        if (friendRelations[u.userId] !== 'accepted') continue;
        if (matches(`${u.firstName} ${u.lastName} ${u.username} ${u.publicId}`)) {
          items.push({
            id: `usr-${u.userId}`,
            scope: 'friends',
            badge: 'Arkadaş',
            title: `${u.firstName} ${u.lastName}`.trim(),
            subtitle: `@${u.username} · ${u.publicId}`,
            accentColor: '#34D399',
            onPress: () => navigateAndClose(`/user/${u.userId}`),
          });
        }
      }
    }

    if (scope === 'all' || scope === 'memories') {
      for (const mem of memories) {
        if (matches(`${mem.caption} ${mem.locationLabel} ${mem.placeTitle ?? ''}`)) {
          items.push({
            id: `mem-${mem.id}`,
            scope: 'memories',
            badge: 'Anı',
            title: mem.caption,
            subtitle: `${mem.locationLabel} · ${mem.takenAtLabel}`,
            accentColor: '#FB7185',
            onPress: () => navigateAndClose('/memories'),
          });
        }
      }
    }

    return items.slice(0, 24);
  }, [
    normQuery,
    scope,
    groups,
    places,
    placeCollections,
    savingsGoals,
    subscriptions,
    knownUsers,
    friendRelations,
    currentUserId,
    memories,
    closeSheet,
  ]);

  const renderScopeIcon = (sc: SearchResultItem['scope'], color: string) => {
    switch (sc) {
      case 'groups':
        return <Users size={15} color={color} />;
      case 'places':
        return <MapPin size={15} color={color} />;
      case 'expenses':
        return <Receipt size={15} color={color} />;
      case 'goals':
        return <Target size={15} color={color} />;
      case 'subs':
        return <RefreshCw size={15} color={color} />;
      case 'friends':
        return <User size={15} color={color} />;
      case 'memories':
        return <Camera size={15} color={color} />;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.14)' }}
          >
            <Search size={15} color="#10B981" />
          </View>
          <View>
            <ZText weight="extrabold" className="text-base text-foreground">
              Evrensel Arama
            </ZText>
            <ZText weight="medium" className="text-[11px] text-muted">
              Gruplar, mekanlar, harcamalar, hedefler ve anılar
            </ZText>
          </View>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      <InputGroup className="bg-surface-secondary border border-border rounded-2xl">
        <InputGroup.Prefix className="pl-3">
          <Search size={15} color="#94A3B8" />
        </InputGroup.Prefix>
        <InputGroup.Input
          placeholder="Örn. Akçakoca, Emirhan, Spotify, Tatil..."
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
        {query.length > 0 ? (
          <InputGroup.Suffix className="pr-2">
            <Pressable
              onPress={() => setQuery('')}
              accessibilityLabel="Aramayı temizle"
              className="h-6 w-6 rounded-full items-center justify-center"
            >
              <X size={13} color="#94A3B8" />
            </Pressable>
          </InputGroup.Suffix>
        ) : null}
      </InputGroup>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row items-center gap-1.5 pb-1">
          {SCOPE_CHIPS.map((chip) => {
            const active = scope === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => {
                  triggerLightHaptic();
                  setScope(chip.key);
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
                  {chip.label}
                </ZText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Quick Ecosystem Shortcuts when query is empty */}
      {!normQuery ? (
        <View className="flex-row flex-wrap gap-2">
          {[
            {
              id: 'sc-ai',
              label: 'Zelro AI',
              icon: <Sparkles size={13} color="#10B981" />,
              path: '/ai',
            },
            {
              id: 'sc-mem',
              label: 'Anı Haritası',
              icon: <Camera size={13} color="#38BDF8" />,
              path: '/memories',
            },
            {
              id: 'sc-widgets',
              label: 'Widgets',
              icon: <LayoutGrid size={13} color="#A78BFA" />,
              path: '/widgets',
            },
            {
              id: 'sc-goals',
              label: 'Hedefler',
              icon: <Coins size={13} color="#F59E0B" />,
              path: '/analytics',
              params: { tab: 'goals' },
            },
          ].map((item) => (
            <SpringPressable
              key={item.id}
              onPress={() => {
                triggerLightHaptic();
                closeSheet();
                if (item.params) {
                  router.push({ pathname: item.path as never, params: item.params });
                } else {
                  router.push(item.path as never);
                }
              }}
              className="flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
            >
              {item.icon}
              <ZText weight="bold" className="text-[11px] text-foreground">
                {item.label}
              </ZText>
            </SpringPressable>
          ))}
        </View>
      ) : null}

      <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
        <View className="gap-2 pb-2">
          {results.length === 0 ? (
            <View className="rounded-2xl bg-surface-secondary border border-border p-5 items-center gap-1.5">
              <Compass size={20} color="#64748B" />
              <ZText weight="bold" className="text-xs text-foreground">
                {normQuery
                  ? `"${query.trim()}" için sonuç bulunamadı`
                  : 'Henüz aranacak veri eklenmedi'}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted text-center">
                Grup, mekan, harcama, hedef veya arkadaş ekledikçe burada anında listelenir.
              </ZText>
            </View>
          ) : (
            results.map((item) => (
              <SpringPressable
                key={item.id}
                onPress={item.onPress}
                className="flex-row items-center gap-3 rounded-2xl bg-surface-secondary border border-border px-3.5 py-2.5"
              >
                <View
                  className="h-9 w-9 rounded-xl items-center justify-center"
                  style={{ backgroundColor: `${item.accentColor}22` }}
                >
                  {renderScopeIcon(item.scope, item.accentColor)}
                </View>
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-1.5">
                    <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                      {item.title}
                    </ZText>
                    <View
                      className="rounded-full px-1.5 py-0.5"
                      style={{ backgroundColor: `${item.accentColor}20` }}
                    >
                      <ZText
                        weight="extrabold"
                        style={{ fontSize: 9, color: item.accentColor }}
                      >
                        {item.badge}
                      </ZText>
                    </View>
                  </View>
                  <ZText weight="medium" className="text-[11px] text-muted mt-0.5" numberOfLines={1}>
                    {item.subtitle}
                  </ZText>
                </View>
                <ChevronRight size={15} color="#64748B" />
              </SpringPressable>
            ))
          )}
        </View>
      </ScrollView>
    </AnimatedSheet>
  );
}
