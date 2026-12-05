import { router } from 'expo-router';
import { Button, Chip } from 'heroui-native';
import { ArrowLeft, Calendar, Camera, Heart, MapPin, Plus, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ZText } from '@/components/ui/ZText';
import { ZelroVectorMap } from '@/features/explore/components/ZelroVectorMap';
import type { VectorMemoryPin } from '@/features/explore/components/ZelroVectorMap.types';
import {
  useDemoWorkspaceStore,
  type SharedMemory,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { MemoryLightboxModal, MOOD_META } from '@/features/memories/components/MemoryLightboxModal';
import { triggerLightHaptic } from '@/lib/haptics';

interface MemoryCluster {
  pin: VectorMemoryPin;
  memories: SharedMemory[];
}

export default function MemoriesMapScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const insets = useSafeAreaInsets();

  const {
    memories,
    groups,
    openSheet,
    toggleMemoryReaction,
  } = useDemoWorkspaceStore();

  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<'all' | number>('all');
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [lightboxMemoryId, setLightboxMemoryId] = useState<string | null>(null);

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const m of memories) {
      if (typeof m.year === 'number') set.add(m.year);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [memories]);

  const filteredMemories = useMemo(() => {
    return memories.filter((m) => {
      if (groupFilter !== 'all' && m.groupId !== groupFilter) return false;
      if (yearFilter !== 'all' && m.year !== yearFilter) return false;
      return true;
    });
  }, [memories, groupFilter, yearFilter]);

  const clusters = useMemo<MemoryCluster[]>(() => {
    const map = new Map<string, SharedMemory[]>();
    for (const m of filteredMemories) {
      const lat = m.latitude ?? 41.0082;
      const lng = m.longitude ?? 28.9784;
      const key = m.placeId ?? `${lat.toFixed(2)}-${lng.toFixed(2)}`;
      const prev = map.get(key) ?? [];
      prev.push(m);
      map.set(key, prev);
    }
    return Array.from(map.entries()).map(([key, items]) => {
      const lead = items[0]!;
      return {
        pin: {
          id: `mpin-${key}`,
          latitude: lead.latitude ?? 41.0082,
          longitude: lead.longitude ?? 28.9784,
          photoUrl: lead.photoUrl,
          count: items.length,
          title: lead.placeTitle ?? lead.locationLabel,
          mood: lead.mood,
          placeId: lead.placeId,
          groupId: lead.groupId,
        },
        memories: items,
      };
    });
  }, [filteredMemories]);

  const memoryPins = useMemo(() => clusters.map((c) => c.pin), [clusters]);

  const activeCluster = useMemo(
    () =>
      selectedClusterId
        ? clusters.find((c) => c.pin.id === selectedClusterId) ?? null
        : null,
    [clusters, selectedClusterId],
  );

  const mapCenter: readonly [number, number] = useMemo(() => {
    if (activeCluster) {
      return [activeCluster.pin.longitude, activeCluster.pin.latitude];
    }
    if (clusters.length > 0) {
      const first = clusters[0]!.pin;
      return [first.longitude, first.latitude];
    }
    return [31.119, 40.92];
  }, [activeCluster, clusters]);

  const displayedMemories = activeCluster ? activeCluster.memories : filteredMemories;
  const lightboxMemory = lightboxMemoryId
    ? memories.find((m) => m.id === lightboxMemoryId) ?? null
    : null;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
        contentContainerClassName="px-4 pb-12 gap-3.5"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2.5 flex-1">
            <SpringPressable
              onPress={() => router.back()}
              accessibilityLabel="Geri"
              className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center"
            >
              <ArrowLeft size={16} color={isLight ? '#0F172A' : '#E2E8F0'} />
            </SpringPressable>
            <View className="flex-1">
              <ZText weight="extrabold" className="text-xl text-foreground tracking-tight">
                Zelro Memories
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Anı Haritası · {memories.length} anı · {clusters.length} konum pini
              </ZText>
            </View>
          </View>

          <Button
            variant="primary"
            size="sm"
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'add-memory' });
            }}
          >
            <Plus size={14} color="#03150E" />
            <Button.Label>Anı Ekle</Button.Label>
          </Button>
        </View>

        {/* Filter Chips: Group & Year */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 px-4">
          <View className="flex-row items-center gap-1.5 pr-6">
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setGroupFilter('all');
                setSelectedClusterId(null);
              }}
              className="px-3 py-1.5 rounded-full border"
              style={{
                backgroundColor:
                  groupFilter === 'all'
                    ? '#10B981'
                    : isLight
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.05)',
                borderColor:
                  groupFilter === 'all'
                    ? '#10B981'
                    : isLight
                      ? 'rgba(15,23,42,0.10)'
                      : 'rgba(255,255,255,0.10)',
              }}
            >
              <ZText
                weight="bold"
                style={{
                  fontSize: 11,
                  color: groupFilter === 'all' ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                }}
              >
                Tüm Geziler ({memories.length})
              </ZText>
            </Pressable>

            {groups.map((g) => {
              const active = groupFilter === g.id;
              return (
                <Pressable
                  key={`mg-${g.id}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setGroupFilter(g.id);
                    setSelectedClusterId(null);
                  }}
                  className="px-3 py-1.5 rounded-full border flex-row items-center gap-1"
                  style={{
                    backgroundColor: active
                      ? '#10B981'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255,255,255,0.05)',
                    borderColor: active
                      ? '#10B981'
                      : isLight
                        ? 'rgba(15,23,42,0.10)'
                        : 'rgba(255,255,255,0.10)',
                  }}
                >
                  <Users size={11} color={active ? '#03150E' : '#10B981'} />
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 11,
                      color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                    }}
                  >
                    {g.name}
                  </ZText>
                </Pressable>
              );
            })}

            {years.map((yr) => {
              const active = yearFilter === yr;
              return (
                <Pressable
                  key={`yr-${yr}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setYearFilter(active ? 'all' : yr);
                  }}
                  className="px-3 py-1.5 rounded-full border flex-row items-center gap-1"
                  style={{
                    backgroundColor: active
                      ? '#38BDF8'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255,255,255,0.05)',
                    borderColor: active
                      ? '#38BDF8'
                      : isLight
                        ? 'rgba(15,23,42,0.10)'
                        : 'rgba(255,255,255,0.10)',
                  }}
                >
                  <Calendar size={11} color={active ? '#03150E' : '#38BDF8'} />
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 11,
                      color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                    }}
                  >
                    {yr}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* flyve.kr style Interactive Photo Pin Map */}
        <ZelroVectorMap
          places={[]}
          friends={[]}
          memoryPins={memoryPins}
          center={mapCenter}
          zoom={clusters.length > 0 ? 11.2 : 5.4}
          height={290}
          defaultMapStyle={isLight ? 'liberty' : 'dark'}
          onSelectMemoryPin={(pinId) => {
            triggerLightHaptic();
            setSelectedClusterId((prev) => (prev === pinId ? null : pinId));
          }}
        />

        {activeCluster ? (
          <View className="flex-row items-center justify-between rounded-2xl bg-surface border border-primary/40 px-3.5 py-2.5">
            <View className="flex-row items-center gap-2 flex-1">
              <MapPin size={14} color="#10B981" />
              <ZText weight="bold" className="text-xs text-foreground flex-1" numberOfLines={1}>
                {activeCluster.pin.title} · {activeCluster.memories.length} fotoğraf anısı
              </ZText>
            </View>
            <Button
              variant="ghost"
              size="sm"
              onPress={() => setSelectedClusterId(null)}
            >
              <Button.Label>Tümünü Göster</Button.Label>
            </Button>
          </View>
        ) : null}

        {/* Chronological Photo Grid & Timeline */}
        {displayedMemories.length === 0 ? (
          <EmptyStateCard
            variant="search"
            title="Anı haritan henüz boş"
            description="Gezdiğin yerlerde fotoğraf ekleyip haritada konum pinleri olarak biriktir. Bir yıl sonra nerelere gittiğini tek bakışta gör."
            actionLabel="İlk Anını Ekle"
            onAction={() => openSheet({ type: 'add-memory' })}
          />
        ) : (
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <ZText weight="extrabold" className="text-sm text-foreground">
                Fotoğraf Anı Geçmişi ({displayedMemories.length})
              </ZText>
              <Chip variant="soft" color="accent" size="sm">
                <Chip.Label>{yearFilter === 'all' ? 'Tüm Tarihler' : String(yearFilter)}</Chip.Label>
              </Chip>
            </View>

            <View className="flex-row flex-wrap gap-3">
              {displayedMemories.map((mem) => {
                const moodInfo = MOOD_META[mem.mood];
                const totalReactions = mem.reactions.reduce((acc, r) => acc + r.count, 0);
                const linkedGroup = mem.groupId
                  ? groups.find((g) => g.id === mem.groupId)
                  : undefined;

                return (
                  <View
                    key={mem.id}
                    className="rounded-3xl bg-surface border border-border overflow-hidden"
                    style={{ width: '48%', flexGrow: 1, minWidth: 156 }}
                  >
                    <SpringPressable
                      onPress={() => {
                        triggerLightHaptic();
                        setLightboxMemoryId(mem.id);
                      }}
                    >
                      <Image
                        source={{ uri: mem.photoUrl }}
                        style={{ width: '100%', height: 150 }}
                        resizeMode="cover"
                      />
                    </SpringPressable>
                    <View className="p-3 gap-1.5">
                      <View className="flex-row items-center justify-between gap-1">
                        <View
                          className="rounded-full px-2 py-0.5"
                          style={{ backgroundColor: `${moodInfo.accent}22` }}
                        >
                          <ZText
                            weight="bold"
                            style={{ fontSize: 10, color: moodInfo.accent }}
                          >
                            {moodInfo.emoji} {moodInfo.label}
                          </ZText>
                        </View>
                        <ZText weight="medium" className="text-[10px] text-muted">
                          {mem.takenAtLabel}
                        </ZText>
                      </View>
                      <ZText weight="bold" className="text-xs text-foreground" numberOfLines={2}>
                        {mem.caption}
                      </ZText>
                      <View className="flex-row items-center gap-1">
                        <MapPin size={10} color="#10B981" />
                        <ZText weight="medium" className="text-[10px] text-muted flex-1" numberOfLines={1}>
                          {mem.locationLabel}
                        </ZText>
                      </View>

                      <View className="flex-row items-center justify-between pt-1.5 border-t border-border">
                        {linkedGroup ? (
                          <Pressable
                            onPress={() => router.push(`/group/${linkedGroup.id}` as never)}
                            className="flex-1 pr-1"
                          >
                            <ZText weight="semibold" style={{ fontSize: 10, color: '#10B981' }} numberOfLines={1}>
                              {linkedGroup.name}
                            </ZText>
                          </Pressable>
                        ) : (
                          <View className="flex-row items-center gap-1">
                            <Camera size={10} color="#64748B" />
                            <ZText weight="medium" className="text-[10px] text-muted">
                              {mem.year ?? 2026}
                            </ZText>
                          </View>
                        )}
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            toggleMemoryReaction(mem.id, '❤️');
                          }}
                          className="flex-row items-center gap-1"
                        >
                          <Heart size={12} color="#FB7185" fill="#FB7185" />
                          <ZText weight="bold" tabular className="text-[10px] text-foreground">
                            {totalReactions}
                          </ZText>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <MemoryLightboxModal
        memory={lightboxMemory}
        memories={displayedMemories}
        onSelectMemory={(mid) => setLightboxMemoryId(mid)}
        onClose={() => setLightboxMemoryId(null)}
      />
    </View>
  );
}
