import {
  formatMinorUnits,
  type LocationShareMode,
  type PlaceCategory,
} from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, Button, Card, Chip, InputGroup, ListGroup, Separator, Spinner } from 'heroui-native';
import {
  BatteryCharging,
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FolderPlus,
  Ghost,
  Grid,
  HardDriveDownload,
  Heart,
  Link2,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  Plus,
  Search,
  Shield,
  Star,
  Users,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import {
  CountFilterPills,
  type CountFilterItem,
} from '@/components/motion/CountFilterPills';
import {
  LivePulseDot,
  MotionCard,
  SpecularHighlight,
} from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { UnderlineTabs } from '@/components/motion/UnderlineTabs';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import {
  CATEGORY_COLOR,
  renderCategoryGlyph,
} from '@/features/explore/components/map-shared';
import { ZelroVectorMap } from '@/features/explore/components/ZelroVectorMap';
import type {
  VectorFriendPin,
  VectorMemoryPin,
} from '@/features/explore/components/ZelroVectorMap.types';
import {
  useDemoWorkspaceStore,
  type LocationPrecision,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { requestCurrentCoordinates } from '@/lib/location';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

type ExploreTab = 'places' | 'radar' | 'guides';
type PlaceFilterKey = 'all' | PlaceCategory;
type PlacesViewMode = 'list' | 'map' | 'grid';
type MapLayerMode = 'places' | 'memories';

const PRECISION_OPTIONS: Array<{ key: LocationPrecision; label: string }> = [
  { key: 'exact', label: 'Tam Konum' },
  { key: 'neighborhood', label: 'Mahalle' },
  { key: 'city', label: 'Şehir' },
];

const FALLBACK_TURKEY_CAMERA = {
  center: [32.85, 39.92] as const,
  zoom: 5.4,
};

const PLACE_FILTER_DEFS: Array<{ key: PlaceFilterKey; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'cafe', label: 'Kafe' },
  { key: 'restaurant', label: 'Yemek' },
  { key: 'nature', label: 'Doğa' },
  { key: 'photo_spot', label: 'Fotoğraf' },
];

const SHARE_MODE_OPTIONS: Array<{
  key: LocationShareMode;
  label: string;
  desc: string;
}> = [
  { key: 'ghost', label: 'Hayalet Modu', desc: 'Konumun kimseye görünmez' },
  { key: 'trip_only', label: 'Sadece Gezide', desc: 'Aktif tatil grubu üyeleri görür' },
  { key: 'timed_1h', label: '1 Saat', desc: '60 dk sonra otomatik kapanır' },
  { key: 'timed_8h', label: '8 Saat', desc: 'Gün sonuna kadar açık kalır' },
  { key: 'always', label: 'Arkadaşlara Açık', desc: 'Onaylı arkadaşların seni görür' },
];

const SOURCE_BADGE_LABEL: Record<string, string> = {
  instagram: 'Instagram Reel',
  tiktok: 'TikTok Video',
  youtube: 'YouTube',
  maps: 'Harita Pin',
  manual: 'Özel Pin',
};

export default function ExploreScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const insets = useSafeAreaInsets();

  const {
    currentUserId,
    knownUsers,
    friendRelations,
    friendLocations,
    myLocationShareMode,
    locationPrecision,
    locationShareGroupId,
    setMyLocationShareMode,
    setLocationPrecision,
    setLocationShareGroupId,
    stopLocationSharing,
    places,
    placeCollections,
    createCollection,
    togglePlaceVisitStatus,
    memories,
    groups,
    cityGuides,
    addSavedPlaceToGroupTrip,
    createCityGuideFromPlaces,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const [tab, setTab] = useState<ExploreTab>('places');
  const [cityKey, setCityKey] = useState<string>('all');
  const [placeFilter, setPlaceFilter] = useState<PlaceFilterKey>('all');
  const [viewMode, setViewMode] = useState<PlacesViewMode>('list');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [newCollectionOpen, setNewCollectionOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [mapLayerMode, setMapLayerMode] = useState<MapLayerMode>('places');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(places[0]?.id ?? null);
  const [customGpsCenter, setCustomGpsCenter] = useState<readonly [number, number] | null>(null);

  const cityPresets = useMemo(() => {
    if (places.length === 0) return [];
    const map = new Map<string, { latSum: number; lonSum: number; count: number }>();
    let totalLat = 0;
    let totalLon = 0;
    for (const p of places) {
      const prev = map.get(p.city) ?? { latSum: 0, lonSum: 0, count: 0 };
      map.set(p.city, {
        latSum: prev.latSum + p.latitude,
        lonSum: prev.lonSum + p.longitude,
        count: prev.count + 1,
      });
      totalLat += p.latitude;
      totalLon += p.longitude;
    }
    const userCities = Array.from(map.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .map(([key, stat]) => ({
        key,
        label: key,
        count: stat.count,
        center: [stat.lonSum / stat.count, stat.latSum / stat.count] as const,
        zoom: 11.8,
      }));

    if (userCities.length === 1) {
      return userCities;
    }

    return [
      {
        key: 'all',
        label: 'Tümü',
        count: places.length,
        center: [totalLon / places.length, totalLat / places.length] as const,
        zoom: 6.4,
      },
      ...userCities,
    ];
  }, [places]);

  const activeCityKey = useMemo(() => {
    if (cityPresets.length === 0) return 'all';
    if (cityPresets.length === 1) return cityPresets[0]!.key;
    if (cityKey === 'all') return 'all';
    return cityPresets.some((c) => c.key === cityKey) ? cityKey : 'all';
  }, [cityKey, cityPresets]);

  const firstPlaceId = places[0]?.id;
  React.useEffect(() => {
    if (firstPlaceId) {
      setSelectedPlaceId(firstPlaceId);
      setCustomGpsCenter(null);
    }
  }, [firstPlaceId]);

  const selectedCity =
    cityPresets.length === 0
      ? FALLBACK_TURKEY_CAMERA
      : (cityPresets.find((c) => c.key === activeCityKey) ?? cityPresets[0]!);
  const [locatingGps, setLocatingGps] = useState(false);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const { height: windowHeight } = useWindowDimensions();

  const acceptedFriendsCount = useMemo(
    () =>
      knownUsers.filter(
        (u) => u.userId !== currentUserId && friendRelations[u.userId] === 'accepted',
      ).length,
    [knownUsers, currentUserId, friendRelations],
  );

  const handleAddPlaceToRoute = (place: (typeof places)[number]) => {
    const targetGroup = groups.find((g) => g.type === 'trip') ?? groups[0];
    if (!targetGroup) {
      triggerWarningHaptic();
      showToast('Önce bir gezi veya grup bütçesi oluştur', 'info');
      openSheet({ type: 'create-group', defaultType: 'trip' });
      return;
    }
    addSavedPlaceToGroupTrip(place.id, targetGroup.id, 1);
    triggerSuccessHaptic();
    showToast(`${place.title} · ${targetGroup.name} rotasına eklendi`, 'success');
  };

  const visibleFriends: VectorFriendPin[] = useMemo(() => {
    if (myLocationShareMode === 'ghost') {
      // Mutual visibility: only show if user isn't strictly ghost, or show empty with explanation
      return [];
    }
    return friendLocations
      .filter((loc) => friendRelations[loc.userId] === 'accepted')
      .map((loc) => {
        const member = knownUsers.find((u) => u.userId === loc.userId);
        return member ? { ...loc, member } : null;
      })
      .filter((x): x is VectorFriendPin => x !== null);
  }, [friendLocations, friendRelations, knownUsers, myLocationShareMode]);

  const cityScopedPlaces = useMemo(
    () =>
      activeCityKey === 'all'
        ? places
        : places.filter((p) => p.city === activeCityKey),
    [places, activeCityKey],
  );

  const placeFilterItems: CountFilterItem<PlaceFilterKey>[] = useMemo(
    () =>
      PLACE_FILTER_DEFS.map((def) => ({
        key: def.key,
        label: def.label,
        count:
          def.key === 'all'
            ? cityScopedPlaces.length
            : cityScopedPlaces.filter((p) => p.category === def.key).length,
      })),
    [cityScopedPlaces],
  );

  const filteredPlaces = useMemo(
    () =>
      cityScopedPlaces.filter((p) => {
        if (placeFilter !== 'all' && p.category !== placeFilter) return false;
        if (
          selectedCollectionId !== 'all' &&
          !(p.collectionIds ?? []).includes(selectedCollectionId)
        ) {
          return false;
        }
        return true;
      }),
    [cityScopedPlaces, placeFilter, selectedCollectionId],
  );

  const memoryPins: VectorMemoryPin[] = useMemo(
    () =>
      memories.map((m) => ({
        id: `exp-mem-${m.id}`,
        latitude: m.latitude ?? 41.0082,
        longitude: m.longitude ?? 28.9784,
        photoUrl: m.photoUrl,
        count: 1,
        title: m.caption,
        mood: m.mood,
        placeId: m.placeId,
        groupId: m.groupId,
      })),
    [memories],
  );

  const estimatedFilteredBudgetMinor = useMemo(
    () => filteredPlaces.reduce((sum, p) => sum + p.estimatedCostMinor, 0),
    [filteredPlaces],
  );

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) ?? null;

  const mapCenter: readonly [number, number] = customGpsCenter
    ? customGpsCenter
    : selectedPlace
      ? [selectedPlace.longitude, selectedPlace.latitude]
      : selectedCity.center;

  const mapZoom = customGpsCenter ? 13.5 : selectedPlace ? 13 : selectedCity.zoom;

  const handleLocateMe = async () => {
    triggerLightHaptic();
    setLocatingGps(true);
    try {
      const res = await requestCurrentCoordinates();
      if (!res.ok || res.latitude === undefined || res.longitude === undefined) {
        triggerWarningHaptic();
        showToast(res.reason ?? 'Konum alınamadı', 'warning');
        return;
      }
      triggerSuccessHaptic();
      setSelectedPlaceId(null);
      setCustomGpsCenter([res.longitude, res.latitude]);
      showToast('Harita anlık GPS konumuna odaklandı', 'success');
    } finally {
      setLocatingGps(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      {/* Header */}
      <View className="flex-row items-center justify-between pt-1">
        <View className="flex-1 pr-2">
          <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
            Keşif &amp; Harita
          </ZText>
          <View className="flex-row items-center gap-1.5 mt-0.5">
            <HardDriveDownload size={11} color="#10B981" />
            <ZText weight="medium" className="text-[11px] text-primary">
              Offline Hazır (18 MB) · {places.length} pin
            </ZText>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'global-search' });
            }}
            accessibilityLabel="Keşif Ara"
            className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center"
          >
            <Search size={15} color={isLight ? '#0F172A' : '#E2E8F0'} />
          </SpringPressable>

          <SpringPressable
            onPress={() => setTab('radar')}
            className="h-9 flex-row items-center gap-1.5 rounded-full bg-surface-secondary border border-border px-2.5"
          >
            {myLocationShareMode === 'ghost' ? (
              <Ghost size={13} color="#94A3B8" />
            ) : (
              <LivePulseDot size={5} color="#10B981" />
            )}
            <ZText weight="bold" className="text-[11px] text-foreground">
              {myLocationShareMode === 'ghost'
                ? 'Hayalet'
                : `${visibleFriends.length} Yakın`}
            </ZText>
          </SpringPressable>

          <Button
            variant="primary"
            size="sm"
            onPress={() => openSheet({ type: 'extract-place' })}
          >
            <Link2 size={14} color="#03150E" />
            <Button.Label>+ Mekan</Button.Label>
          </Button>
        </View>
      </View>

      {/* City Focus Selector — Only Populated Cities */}
      {cityPresets.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 px-4">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 20 }}>
            {cityPresets.map((city) => {
              const active = activeCityKey === city.key;
              return (
                <Pressable
                  key={city.key}
                  onPress={() => {
                    triggerLightHaptic();
                    const nextKey =
                      active && city.key !== 'all' && cityPresets.length > 1
                        ? 'all'
                        : city.key;
                    setCityKey(nextKey);
                    setSelectedPlaceId(null);
                    setCustomGpsCenter(null);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor: active
                      ? '#10B981'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255,255,255,0.06)',
                    borderColor: active
                      ? '#10B981'
                      : isLight
                        ? 'rgba(15,23,42,0.10)'
                        : 'rgba(255,255,255,0.12)',
                  }}
                >
                  <Compass size={12} color={active ? '#03150E' : '#10B981'} />
                  <ZText
                    weight="bold"
                    style={{
                      fontSize: 12,
                      color: active ? '#03150E' : isLight ? '#0F172A' : '#F8FAFC',
                    }}
                  >
                    {city.label} · {city.count}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* Map Layer Toggle: Mekanlar | Anı Haritası */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1 rounded-full bg-surface-secondary border border-border p-1">
          {(
            [
              { key: 'places', label: 'Mekan Pinleri' },
              { key: 'memories', label: `Anı Haritası (${memories.length})` },
            ] as const
          ).map((layer) => {
            const active = mapLayerMode === layer.key;
            return (
              <Pressable
                key={layer.key}
                onPress={() => {
                  triggerLightHaptic();
                  setMapLayerMode(layer.key);
                }}
                className="px-3 py-1 rounded-full"
                style={{
                  backgroundColor: active ? '#10B981' : 'transparent',
                }}
              >
                <ZText
                  weight="bold"
                  style={{
                    fontSize: 11,
                    color: active ? '#03150E' : isLight ? '#334155' : '#94A3B8',
                  }}
                >
                  {layer.label}
                </ZText>
              </Pressable>
            );
          })}
        </View>

        <SpringPressable
          onPress={() => router.push('/memories')}
          className="flex-row items-center gap-1 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
        >
          <Camera size={12} color="#38BDF8" />
          <ZText weight="bold" className="text-[11px] text-foreground">
            Anı Duvarı →
          </ZText>
        </SpringPressable>
      </View>

      {/* Hero Interactive Free Vector Map (OpenFreeMap + MapLibre Web & Native WebView) */}
      <ZelroVectorMap
        places={mapLayerMode === 'places' ? filteredPlaces : []}
        friends={visibleFriends}
        memoryPins={mapLayerMode === 'memories' ? memoryPins : []}
        selectedPlaceId={selectedPlaceId}
        center={mapCenter}
        zoom={mapZoom}
        height={295}
        onToggleFullscreen={() => setMapFullscreen(true)}
        onSelectPlace={(id) => {
          triggerLightHaptic();
          setSelectedPlaceId(id);
        }}
        onSelectMemoryPin={() => {
          triggerLightHaptic();
          router.push('/memories');
        }}
        onSelectFriend={(userId) => {
          triggerLightHaptic();
          router.push({ pathname: '/user/[id]', params: { id: userId } });
        }}
      />

      {/* Selected Pin Quick Card */}
      {selectedPlace ? (
        <View className="rounded-3xl bg-surface border border-primary/35 p-3.5 flex-row items-center justify-between gap-3">
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.push({ pathname: '/place/[id]', params: { id: selectedPlace.id } });
            }}
            className="flex-row items-center gap-3 flex-1"
          >
            {selectedPlace.coverImageUrl ? (
              <Image
                source={{ uri: selectedPlace.coverImageUrl }}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: CATEGORY_COLOR[selectedPlace.category],
                }}
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: CATEGORY_COLOR[selectedPlace.category],
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {renderCategoryGlyph(selectedPlace.category, 18, '#FFFFFF')}
              </View>
            )}
            <View className="flex-1">
              <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                {selectedPlace.title}
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
                {selectedPlace.city} · {selectedPlace.neighborhood} · ~
                {formatMinorUnits(selectedPlace.estimatedCostMinor, 'TRY', 'tr-TR')}
              </ZText>
            </View>
          </Pressable>
          <View className="flex-row items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onPress={() => {
                triggerLightHaptic();
                router.push({ pathname: '/place/[id]', params: { id: selectedPlace.id } });
              }}
            >
              <Button.Label>Detay</Button.Label>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => handleAddPlaceToRoute(selectedPlace)}
            >
              <Button.Label>Rotaya Ekle</Button.Label>
            </Button>
          </View>
        </View>
      ) : null}

      {/* Section Tabs */}
      <UnderlineTabs
        value={tab}
        onChange={setTab}
        items={[
          { key: 'places', label: `Mekanlar (${places.length})` },
          { key: 'radar', label: `Radar (${visibleFriends.length})` },
          { key: 'guides', label: `Rehberler (${cityGuides.length})` },
        ]}
      />

      {/* Tab 1: Saved AI Places + Modern Collections (Liste | Harita | Foto Grid) */}
      {tab === 'places' ? (
        <View className="gap-3.5">
          {/* Liste | Harita | Foto Grid Mode Switch */}
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row gap-1 rounded-2xl bg-surface-secondary border border-border p-1">
              {(
                [
                  { key: 'list', label: 'Liste', Icon: List },
                  { key: 'map', label: 'Harita', Icon: MapIcon },
                  { key: 'grid', label: 'Foto Grid', Icon: Grid },
                ] as const
              ).map(({ key, label, Icon }) => {
                const active = viewMode === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      triggerLightHaptic();
                      setViewMode(key);
                      if (key === 'map') {
                        setMapLayerMode('places');
                      }
                    }}
                    className="flex-1 flex-row items-center justify-center gap-1 py-1.5 rounded-xl"
                    style={{
                      backgroundColor: active ? '#10B981' : 'transparent',
                    }}
                  >
                    <Icon size={12} color={active ? '#03150E' : '#94A3B8'} />
                    <ZText
                      weight="bold"
                      style={{
                        fontSize: 11,
                        color: active ? '#03150E' : isLight ? '#475569' : '#94A3B8',
                      }}
                    >
                      {label}
                    </ZText>
                  </Pressable>
                );
              })}
            </View>

            <SpringPressable
              onPress={() => {
                triggerLightHaptic();
                setNewCollectionOpen((prev) => !prev);
              }}
              className="h-9 px-3 rounded-2xl bg-surface-secondary border border-border flex-row items-center gap-1"
            >
              <FolderPlus size={13} color="#10B981" />
              <ZText weight="bold" className="text-[11px] text-foreground">
                Yeni Liste
              </ZText>
            </SpringPressable>
          </View>

          {newCollectionOpen ? (
            <View className="rounded-2xl bg-surface border border-primary/40 p-3 flex-row items-center gap-2">
              <View className="flex-1">
                <InputGroup>
                  <InputGroup.Input
                    value={newCollectionName}
                    onChangeText={setNewCollectionName}
                    placeholder="Örn. Hafta Sonu Kaçamakları"
                  />
                </InputGroup>
              </View>
              <Button
                variant="primary"
                size="sm"
                onPress={() => {
                  const clean = newCollectionName.trim();
                  if (!clean) return;
                  const created = createCollection({ name: clean, emoji: '📍' });
                  setSelectedCollectionId(created.id);
                  setNewCollectionName('');
                  setNewCollectionOpen(false);
                  triggerSuccessHaptic();
                  showToast(`${created.name} koleksiyonu oluşturuldu`, 'success');
                }}
              >
                <Button.Label>Oluştur</Button.Label>
              </Button>
            </View>
          ) : null}

          {/* Horizontal Collections Filter Strip */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 px-4">
            <View className="flex-row items-center gap-1.5 pr-6">
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setSelectedCollectionId('all');
                }}
                className="px-3 py-1.5 rounded-full border"
                style={{
                  backgroundColor:
                    selectedCollectionId === 'all'
                      ? '#10B981'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255,255,255,0.05)',
                  borderColor:
                    selectedCollectionId === 'all'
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
                    color:
                      selectedCollectionId === 'all'
                        ? '#03150E'
                        : isLight
                          ? '#0F172A'
                          : '#E2E8F0',
                  }}
                >
                  Tüm Koleksiyonlar ({places.length})
                </ZText>
              </Pressable>

              {placeCollections.map((col) => {
                const active = selectedCollectionId === col.id;
                const count = places.filter((p) => p.collectionIds?.includes(col.id)).length;
                return (
                  <Pressable
                    key={col.id}
                    onPress={() => {
                      triggerLightHaptic();
                      setSelectedCollectionId(col.id);
                    }}
                    className="px-3 py-1.5 rounded-full border"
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
                    <ZText
                      weight="bold"
                      style={{
                        fontSize: 11,
                        color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                      }}
                    >
                      {col.emoji} {col.name} ({count})
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <CountFilterPills
            items={placeFilterItems}
            value={placeFilter}
            onChange={(next) => {
              triggerLightHaptic();
              setPlaceFilter(next);
            }}
          />

          {places.length === 0 ? (
            <EmptyStateCard
              variant="search"
              title="Haritanda henüz mekan yok"
              description="Gezeceğin şehirdeki mekanları manuel veya sosyal medya linkiyle pinleyip rotana bağla."
              actionLabel="İlk Mekanını Ekle"
              onAction={() => openSheet({ type: 'extract-place' })}
            />
          ) : (
            <>
              {/* Golden Bridge A.1: Haritadan Bütçeye Tek Tık */}
              <View className="rounded-3xl bg-surface border border-primary/30 p-3.5 flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-2.5 flex-1">
                  <View className="h-9 w-9 rounded-2xl bg-emerald-500/15 items-center justify-center">
                    <Wallet size={17} color="#10B981" />
                  </View>
                  <View className="flex-1">
                    <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                      {filteredPlaces.length} mekan için tahmini rota bütçesi
                    </ZText>
                    <ZText weight="extrabold" tabular className="text-sm text-primary">
                      {formatMinorUnits(estimatedFilteredBudgetMinor, 'TRY', 'tr-TR')} / kişi
                    </ZText>
                  </View>
                </View>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    triggerLightHaptic();
                    openSheet({ type: 'create-group', defaultType: 'trip' });
                  }}
                >
                  <Button.Label>Grup Bütçesi Kur</Button.Label>
                </Button>
              </View>

              {filteredPlaces.length === 0 ? (
                <EmptyStateCard
                  variant="search"
                  title="Bu kategoride mekan yok"
                  description="Farklı bir kategori seçebilir veya bu türe yeni bir mekan ekleyebilirsin."
                  actionLabel="Tümünü Göster"
                  onAction={() => setPlaceFilter('all')}
                />
              ) : null}
            </>
          )}

          {viewMode === 'grid' && filteredPlaces.length > 0 ? (
            <View className="flex-row flex-wrap gap-3">
              {filteredPlaces.map((place) => {
                const isVisited = place.visitStatus === 'visited';
                return (
                  <View
                    key={`grid-${place.id}`}
                    className="rounded-3xl bg-surface border border-border overflow-hidden"
                    style={{ width: '47.5%', flexGrow: 1, minWidth: 152 }}
                  >
                    <SpringPressable
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedPlaceId(place.id);
                        router.push({ pathname: '/place/[id]', params: { id: place.id } });
                      }}
                    >
                      <View style={{ height: 122, backgroundColor: `${CATEGORY_COLOR[place.category]}24` }}>
                        {place.coverImageUrl ? (
                          <Image
                            source={{ uri: place.coverImageUrl }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            {renderCategoryGlyph(place.category, 28, CATEGORY_COLOR[place.category])}
                          </View>
                        )}
                      </View>
                    </SpringPressable>
                    <View className="p-2.5 gap-1.5">
                      <ZText weight="bold" className="text-xs text-foreground" numberOfLines={1}>
                        {place.title}
                      </ZText>
                      <ZText weight="medium" className="text-[10px] text-muted" numberOfLines={1}>
                        {place.city} · {place.neighborhood}
                      </ZText>
                      <View className="flex-row items-center justify-between pt-1">
                        <Pressable
                          onPress={() => {
                            triggerSuccessHaptic();
                            togglePlaceVisitStatus(place.id);
                            showToast(
                              isVisited ? 'Gidilecek listesine alındı' : 'Gidildi ✓ olarak işaretlendi',
                              'success',
                            );
                          }}
                          className="rounded-full px-2.5 py-1 flex-row items-center gap-1"
                          style={{
                            backgroundColor: isVisited ? '#10B981' : 'rgba(16, 185, 129, 0.14)',
                          }}
                        >
                          {isVisited ? <Check size={10} color="#03150E" /> : null}
                          <ZText
                            weight="extrabold"
                            style={{ fontSize: 10, color: isVisited ? '#03150E' : '#10B981' }}
                          >
                            {isVisited ? 'Gidildi' : 'Gidilecek'}
                          </ZText>
                        </Pressable>

                        <ZText weight="bold" tabular className="text-[10px] text-foreground">
                          ~{formatMinorUnits(place.estimatedCostMinor, 'TRY', 'tr-TR')}
                        </ZText>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
          <View className="gap-3">
            {filteredPlaces.map((place, idx) => {
              const isSelected = selectedPlaceId === place.id;
              const isVisited = place.visitStatus === 'visited';
              return (
                <MotionCard key={place.id} index={idx} enableLayout>
                  <View
                    className={`rounded-3xl bg-surface border p-3.5 gap-3 overflow-hidden relative ${
                      isSelected ? 'border-primary' : 'border-border'
                    }`}
                  >
                    <SpecularHighlight
                      tintColor={
                        isSelected ? `${CATEGORY_COLOR[place.category]}66` : undefined
                      }
                    />

                    <SpringPressable
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedPlaceId(place.id);
                        setCityKey(place.city);
                        router.push({ pathname: '/place/[id]', params: { id: place.id } });
                      }}
                      className="gap-3"
                    >
                      {/* Visual Place Cover Banner */}
                      <View
                        className="rounded-2xl overflow-hidden relative"
                        style={{
                          height: 132,
                          backgroundColor: `${CATEGORY_COLOR[place.category]}24`,
                        }}
                      >
                        {place.coverImageUrl ? (
                          <Image
                            source={{ uri: place.coverImageUrl }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            {renderCategoryGlyph(place.category, 32, CATEGORY_COLOR[place.category])}
                          </View>
                        )}

                        <LinearGradient
                          colors={['rgba(5, 7, 11, 0.45)', 'transparent', 'rgba(5, 7, 11, 0.72)']}
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: 0,
                            bottom: 0,
                            justifyContent: 'space-between',
                            padding: 10,
                          }}
                        >
                          <View className="flex-row items-center justify-between">
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4,
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 999,
                                backgroundColor: 'rgba(10, 12, 18, 0.80)',
                              }}
                            >
                              <Star size={11} color="#FBBF24" fill="#FBBF24" />
                              <ZText weight="bold" tabular style={{ color: '#FFFFFF', fontSize: 11 }}>
                                {(place.rating ?? 4.7).toFixed(1)}
                              </ZText>
                              <ZText weight="medium" style={{ color: '#CBD5E1', fontSize: 10 }}>
                                · {place.priceLevel ?? '₺₺'}
                              </ZText>
                            </View>

                            <Chip variant="soft" color="accent" size="sm" className="self-center">
                              <Chip.Label>{SOURCE_BADGE_LABEL[place.sourcePlatform] ?? 'Pin'}</Chip.Label>
                            </Chip>
                          </View>

                          <View className="flex-row items-center justify-between">
                            <ZText weight="semibold" style={{ color: '#E2E8F0', fontSize: 11 }}>
                              {place.bestTimeLabel ?? `${place.memoryCount} fotoğraf anısı`}
                            </ZText>
                            <ZText weight="bold" style={{ color: '#6EE7B7', fontSize: 11 }}>
                              Detayı Gör →
                            </ZText>
                          </View>
                        </LinearGradient>
                      </View>

                      <View className="flex-row items-center justify-between gap-2">
                        <View className="flex-row items-center gap-3 flex-1">
                          <View
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 13,
                              backgroundColor: CATEGORY_COLOR[place.category],
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {renderCategoryGlyph(place.category, 17, '#FFFFFF')}
                          </View>
                          <View className="flex-1">
                            <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                              {place.title}
                            </ZText>
                            <ZText weight="medium" className="text-xs text-muted" numberOfLines={1}>
                              {place.city} · {place.neighborhood}
                            </ZText>
                          </View>
                        </View>
                      </View>

                      <ZText weight="medium" className="text-xs text-muted leading-4">
                        {place.aiSummary}
                      </ZText>

                      {place.highlights && place.highlights.length > 0 ? (
                        <View className="flex-row flex-wrap gap-1.5">
                          {place.highlights.slice(0, 2).map((h) => (
                            <View
                              key={h.id}
                              className="rounded-full bg-surface-secondary border border-border px-2.5 py-1"
                            >
                              <ZText weight="semibold" className="text-[10px] text-foreground" numberOfLines={1}>
                                {h.title}
                              </ZText>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </SpringPressable>

                    <View className="flex-row items-center justify-between pt-2 border-t border-border">
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => {
                            triggerSuccessHaptic();
                            togglePlaceVisitStatus(place.id);
                            showToast(
                              isVisited ? 'Gidilecek listesine alındı' : 'Gidildi ✓ olarak işaretlendi',
                              'success',
                            );
                          }}
                          className="rounded-full px-2.5 py-1 flex-row items-center gap-1 border"
                          style={{
                            backgroundColor: isVisited
                              ? '#10B981'
                              : isLight
                                ? 'rgba(15, 23, 42, 0.05)'
                                : 'rgba(255, 255, 255, 0.06)',
                            borderColor: isVisited
                              ? '#10B981'
                              : isLight
                                ? 'rgba(15, 23, 42, 0.10)'
                                : 'rgba(255, 255, 255, 0.10)',
                          }}
                        >
                          {isVisited ? <Check size={10} color="#03150E" /> : null}
                          <ZText
                            weight="bold"
                            style={{
                              fontSize: 10,
                              color: isVisited ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                            }}
                          >
                            {isVisited ? 'Gidildi' : 'Gidilecek'}
                          </ZText>
                        </Pressable>
                        <ZText weight="bold" tabular className="text-xs text-foreground">
                          ~{formatMinorUnits(place.estimatedCostMinor, 'TRY', 'tr-TR')}
                        </ZText>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onPress={() => {
                            setCustomGpsCenter(null);
                            setSelectedPlaceId(place.id);
                            setCityKey(place.city);
                          }}
                        >
                          <MapPin size={13} color="#10B981" />
                          <Button.Label>Odakla</Button.Label>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onPress={() => handleAddPlaceToRoute(place)}
                        >
                          <Button.Label>Rotaya Ekle</Button.Label>
                        </Button>
                      </View>
                    </View>
                  </View>
                </MotionCard>
              );
            })}
          </View>
          )}
        </View>
      ) : null}

      {/* Tab 2: Privacy-First Friend Radar */}
      {tab === 'radar' ? (
        <View className="gap-3.5">
          <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <ZText weight="bold" className="text-sm text-foreground">
                  Konum Gizliliği Kontrolün
                </ZText>
                <ZText weight="medium" className="text-xs text-muted mt-0.5">
                  Sadece onaylı arkadaşların seçtiğin modda konumunu görür
                </ZText>
              </View>
              <Button
                variant="secondary"
                size="sm"
                isDisabled={locatingGps}
                onPress={() => void handleLocateMe()}
              >
                {locatingGps ? (
                  <Spinner size="sm" color="#10B981" />
                ) : (
                  <Navigation size={13} color="#10B981" />
                )}
                <Button.Label>{locatingGps ? 'Konum...' : 'GPS Konumum'}</Button.Label>
              </Button>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
              <View className="flex-row gap-2 px-1">
                {SHARE_MODE_OPTIONS.map((opt) => {
                  const active = myLocationShareMode === opt.key;
                  return (
                    <SpringPressable
                      key={opt.key}
                      onPress={() => {
                        setMyLocationShareMode(opt.key);
                        showToast(`Konum modu: ${opt.label}`, 'info');
                      }}
                      className={`rounded-full px-3 py-1.5 border ${
                        active
                          ? 'bg-accent border-accent'
                          : 'bg-surface-secondary border-border'
                      }`}
                    >
                      <ZText
                        weight="bold"
                        style={active ? { color: '#03150E', fontSize: 11 } : { fontSize: 11 }}
                        className={active ? '' : 'text-foreground'}
                      >
                        {opt.label}
                      </ZText>
                    </SpringPressable>
                  );
                })}
              </View>
            </ScrollView>

            {/* Privacy Assurance + 1-Tap Stop Button */}
            <View
              className="rounded-2xl border px-3 py-2.5 flex-row items-center justify-between gap-2"
              style={{
                backgroundColor:
                  myLocationShareMode === 'ghost'
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'rgba(244, 63, 94, 0.08)',
                borderColor:
                  myLocationShareMode === 'ghost'
                    ? 'rgba(16, 185, 129, 0.24)'
                    : 'rgba(244, 63, 94, 0.28)',
              }}
            >
              <View className="flex-row items-center gap-2 flex-1">
                <Shield
                  size={15}
                  color={myLocationShareMode === 'ghost' ? '#10B981' : '#FB7185'}
                />
                <ZText weight="semibold" className="text-[11px] text-foreground flex-1">
                  {myLocationShareMode === 'ghost'
                    ? 'Varsayılan gizlilik aktif: Konumun tamamen gizli.'
                    : 'Konum paylaşımın şu an açık.'}
                </ZText>
              </View>

              {myLocationShareMode !== 'ghost' ? (
                <Button
                  variant="danger"
                  size="sm"
                  onPress={() => {
                    triggerWarningHaptic();
                    stopLocationSharing();
                    showToast('Konum paylaşımı tek dokunuşla durduruldu', 'info');
                  }}
                >
                  <Button.Label>Paylaşımı Durdur</Button.Label>
                </Button>
              ) : null}
            </View>

            {/* Precision Selector: Tam Konum | Mahalle | Şehir */}
            <View className="gap-1.5">
              <ZText weight="bold" className="text-[10px] uppercase tracking-wider text-muted">
                KONUM HASSASİYETİ
              </ZText>
              <View className="flex-row gap-1.5">
                {PRECISION_OPTIONS.map((pOpt) => {
                  const active = locationPrecision === pOpt.key;
                  return (
                    <Pressable
                      key={pOpt.key}
                      onPress={() => {
                        triggerLightHaptic();
                        setLocationPrecision(pOpt.key);
                        showToast(`Konum hassasiyeti: ${pOpt.label}`, 'info');
                      }}
                      className="flex-1 py-1.5 rounded-xl border items-center"
                      style={{
                        backgroundColor: active
                          ? '#10B981'
                          : isLight
                            ? '#FFFFFF'
                            : 'rgba(255,255,255,0.04)',
                        borderColor: active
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
                          color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                        }}
                      >
                        {pOpt.label}
                      </ZText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Group-Scoped Location Share Selector */}
            {groups.length > 0 ? (
              <View className="gap-1.5">
                <ZText weight="bold" className="text-[10px] uppercase tracking-wider text-muted">
                  GRUP BAZLI PAYLAŞIM
                </ZText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-1.5">
                    <Pressable
                      onPress={() => setLocationShareGroupId(null)}
                      className="px-3 py-1 rounded-full border"
                      style={{
                        backgroundColor:
                          locationShareGroupId === null
                            ? '#10B981'
                            : isLight
                              ? '#FFFFFF'
                              : 'rgba(255,255,255,0.04)',
                        borderColor:
                          locationShareGroupId === null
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
                          color:
                            locationShareGroupId === null
                              ? '#03150E'
                              : isLight
                                ? '#0F172A'
                                : '#E2E8F0',
                        }}
                      >
                        Tüm Onaylı Arkadaşlar
                      </ZText>
                    </Pressable>
                    {groups.map((g) => {
                      const active = locationShareGroupId === g.id;
                      return (
                        <Pressable
                          key={`radg-${g.id}`}
                          onPress={() => setLocationShareGroupId(g.id)}
                          className="px-3 py-1 rounded-full border"
                          style={{
                            backgroundColor: active
                              ? '#10B981'
                              : isLight
                                ? '#FFFFFF'
                                : 'rgba(255,255,255,0.04)',
                            borderColor: active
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
                              color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                            }}
                          >
                            {g.name}
                          </ZText>
                        </Pressable>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            ) : null}
          </Card>

          {visibleFriends.length === 0 ? (
            myLocationShareMode === 'ghost' ? (
              <Alert status="default" className="rounded-3xl p-5">
                <Alert.Indicator>
                  <Ghost size={22} color="#8B93A7" />
                </Alert.Indicator>
                <Alert.Content>
                  <Alert.Title>Hayalet Modundasın</Alert.Title>
                  <Alert.Description>
                    Karşılıklı gizlilik gereği Hayalet Modu açıkken arkadaş radarı duraklatılır.
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : acceptedFriendsCount === 0 ? (
              <EmptyStateCard
                variant="folder"
                title="Henüz arkadaş eklemedin"
                description="Ad soyad, @kullanıcı adı veya Zelro ID ile arkadaşlarını ekleyip canlı radar paylaşımına başlayabilirsin."
                actionLabel="Arkadaş Ekle"
                onAction={() => openSheet({ type: 'add-friend' })}
              />
            ) : (
              <Alert status="default" className="rounded-3xl p-5">
                <Alert.Indicator>
                  <Navigation size={22} color="#10B981" />
                </Alert.Indicator>
                <Alert.Content>
                  <Alert.Title>{acceptedFriendsCount} Arkadaşın Bağlı</Alert.Title>
                  <Alert.Description>
                    Şu an canlı GPS konumu paylaşan arkadaşın görünmüyor. Konumunu güncellemek için GPS Konumum butonunu kullanabilirsin.
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            )
          ) : (
            <ListGroup className="rounded-3xl bg-surface border border-border overflow-hidden">
              {visibleFriends.map((friend, idx) => (
                <React.Fragment key={friend.userId}>
                  {idx > 0 ? <Separator className="mx-4" /> : null}
                  <ListGroup.Item
                    onPress={() => {
                      triggerLightHaptic();
                      router.push({
                        pathname: '/user/[id]',
                        params: { id: friend.userId },
                      });
                    }}
                  >
                    <ListGroup.ItemPrefix>
                      <MemberAvatarCircle member={friend.member} size="md" />
                    </ListGroup.ItemPrefix>
                    <ListGroup.ItemContent>
                      <View className="flex-row items-center gap-2">
                        <ListGroup.ItemTitle
                          style={{ fontFamily: 'PlusJakartaSans_700Bold' }}
                          className="text-sm text-foreground"
                        >
                          {friend.member.firstName} {friend.member.lastName}
                        </ListGroup.ItemTitle>
                        {friend.activityLabel ? (
                          <View className="rounded-full bg-surface-secondary border border-border px-2 py-0.5">
                            <ZText weight="semibold" style={{ fontSize: 10 }} className="text-primary">
                              {friend.activityLabel}
                            </ZText>
                          </View>
                        ) : null}
                      </View>
                      <ListGroup.ItemDescription
                        style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                        className="text-xs text-muted"
                      >
                        {friend.placeLabel} · {friend.updatedLabel}
                        {friend.activeGroupName ? ` (${friend.activeGroupName})` : ''}
                      </ListGroup.ItemDescription>
                    </ListGroup.ItemContent>
                    <ListGroup.ItemSuffix>
                      <View className="items-end gap-1">
                        <View className="flex-row items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5">
                          <Navigation size={11} color="#10B981" />
                          <ZText weight="bold" style={{ fontSize: 10, color: '#34D399' }}>
                            {friend.city}
                          </ZText>
                        </View>
                        {typeof friend.batteryPercent === 'number' ? (
                          <View className="flex-row items-center gap-0.5">
                            <BatteryCharging size={10} color="#8B93A7" />
                            <ZText weight="semibold" tabular style={{ fontSize: 10 }} className="text-muted">
                              %{friend.batteryPercent}
                            </ZText>
                          </View>
                        ) : null}
                      </View>
                    </ListGroup.ItemSuffix>
                  </ListGroup.Item>
                </React.Fragment>
              ))}
            </ListGroup>
          )}
        </View>
      ) : null}

      {/* Tab 3: Curated City Guides */}
      {tab === 'guides' ? (
        <View className="gap-3">
          {cityGuides.length === 0 ? (
            <EmptyStateCard
              variant="search"
              title="Henüz şehir rehberi yok"
              description={
                places.length > 0
                  ? 'Kaydettiğin mekanlardan tek dokunuşla paylaşılabilir şehir rehberi oluşturabilirsin.'
                  : 'Önce haritana mekan ekle, ardından tek dokunuşla kendi şehir rehberini oluştur.'
              }
              actionLabel={
                places.length > 0 ? 'Mekanlarımdan Rehber Oluştur' : 'İlk Mekanını Ekle'
              }
              onAction={() => {
                if (places.length > 0) {
                  const g = createCityGuideFromPlaces();
                  if (g) {
                    triggerSuccessHaptic();
                    showToast(`${g.title} oluşturuldu!`, 'success');
                  }
                } else {
                  openSheet({ type: 'extract-place' });
                }
              }}
            />
          ) : (
          cityGuides.map((guide, idx) => {
            const author = knownUsers.find((u) => u.userId === guide.authorUserId);
            return (
              <MotionCard key={guide.id} index={idx}>
                <View
                  className="rounded-3xl overflow-hidden border border-border bg-surface relative"
                >
                  <SpecularHighlight tintColor="rgba(99, 102, 241, 0.45)" />
                <LinearGradient
                  colors={
                    isLight
                      ? ['#F8FAFC', '#FFFFFF']
                      : ['rgba(99, 102, 241, 0.14)', '#0C0E14']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ padding: 16, gap: 10 }}
                >
                  <View className="flex-row items-center justify-between">
                    <Chip variant="soft" color="accent" size="sm" className="self-center">
                      <Chip.Label>{guide.city} Rehberi</Chip.Label>
                    </Chip>
                    <View className="flex-row items-center gap-1">
                      <Heart size={13} color="#FB7185" />
                      <ZText weight="bold" tabular className="text-xs text-muted">
                        {guide.likesCount}
                      </ZText>
                    </View>
                  </View>

                  <View className="gap-1">
                    <ZText weight="extrabold" className="text-base text-foreground">
                      {guide.title}
                    </ZText>
                    <ZText weight="medium" className="text-xs text-muted leading-4">
                      {guide.description}
                    </ZText>
                  </View>

                  <View className="flex-row flex-wrap gap-1.5">
                    {guide.placeIds.map((pid) => {
                      const guidePlace = places.find((p) => p.id === pid);
                      if (!guidePlace) return null;
                      return (
                        <Pressable
                          key={pid}
                          onPress={() => {
                            triggerLightHaptic();
                            router.push({
                              pathname: '/place/[id]',
                              params: { id: guidePlace.id },
                            });
                          }}
                          className="rounded-full bg-surface-secondary border border-border px-2.5 py-1 flex-row items-center gap-1"
                        >
                          <MapPin size={10} color={CATEGORY_COLOR[guidePlace.category]} />
                          <ZText weight="semibold" className="text-[11px] text-foreground">
                            {guidePlace.title}
                          </ZText>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View className="flex-row items-center justify-between pt-2 border-t border-border">
                    {author ? (
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/user/[id]',
                            params: { id: author.userId },
                          })
                        }
                        className="flex-row items-center gap-2"
                      >
                        <MemberAvatarCircle member={author} size="xs" />
                        <ZText weight="semibold" className="text-xs text-foreground">
                          @{author.username}
                        </ZText>
                      </Pressable>
                    ) : (
                      <View className="flex-row items-center gap-1">
                        <Users size={13} color="#8B93A7" />
                        <ZText weight="medium" className="text-xs text-muted">
                          Zelro Küratör
                        </ZText>
                      </View>
                    )}

                    <Button
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        triggerSuccessHaptic();
                        setCityKey(guide.city);
                        setSelectedPlaceId(guide.placeIds[0] ?? null);
                        showToast(`${guide.city} rehberi haritada açıldı`, 'info');
                      }}
                    >
                      <Bookmark size={13} color="#10B981" />
                      <Button.Label>{guide.placeIds.length} Durağı Gör</Button.Label>
                    </Button>
                  </View>
                </LinearGradient>
                </View>
              </MotionCard>
            );
          })
          )}
        </View>
      ) : null}

      {/* Fullscreen Airbnb / Zenly Discovery Map Modal */}
      <Modal
        visible={mapFullscreen}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setMapFullscreen(false)}
      >
        <View className="flex-1 bg-background items-center">
          <View className="w-full max-w-[430px] flex-1 relative bg-surface">
            <ZelroVectorMap
              places={mapLayerMode === 'places' ? filteredPlaces : []}
              friends={visibleFriends}
              memoryPins={mapLayerMode === 'memories' ? memoryPins : []}
              selectedPlaceId={selectedPlaceId}
              center={mapCenter}
              zoom={mapZoom}
              height={Math.max(560, windowHeight)}
              isFullscreen
              topInset={insets.top}
              onToggleFullscreen={() => setMapFullscreen(false)}
              onSelectPlace={(id) => {
                triggerLightHaptic();
                setSelectedPlaceId(id);
              }}
              onSelectFriend={(userId) => {
                setMapFullscreen(false);
                router.push({ pathname: '/user/[id]', params: { id: userId } });
              }}
            />

            {/* Floating Populated-Only City & Category Filter Row (Full Width, Zero Overlap with Row-1 Close) */}
            {cityPresets.length > 0 ? (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  top: insets.top + 52,
                  left: 0,
                  right: 0,
                  zIndex: 45,
                }}
              >
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 12,
                    gap: 6,
                    alignItems: 'center',
                  }}
                >
                  {cityPresets.map((city) => {
                    const active = activeCityKey === city.key;
                    return (
                      <Pressable
                        key={`fs-${city.key}`}
                        onPress={() => {
                          triggerLightHaptic();
                          const nextKey =
                            active && city.key !== 'all' && cityPresets.length > 1
                              ? 'all'
                              : city.key;
                          setCityKey(nextKey);
                          setSelectedPlaceId(null);
                          setCustomGpsCenter(null);
                        }}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 999,
                          backgroundColor: active ? '#10B981' : 'rgba(12, 14, 20, 0.86)',
                          borderWidth: 1,
                          borderColor: active ? '#34D399' : 'rgba(255,255,255,0.16)',
                        }}
                      >
                        <ZText
                          weight="bold"
                          style={{
                            fontSize: 11,
                            color: active ? '#03150E' : '#F8FAFC',
                          }}
                        >
                          {city.label} · {city.count}
                        </ZText>
                      </Pressable>
                    );
                  })}

                  {(() => {
                    const populatedCats = placeFilterItems.filter(
                      (i) => i.key !== 'all' && i.count > 0,
                    );
                    if (populatedCats.length === 0) return null;
                    return (
                      <>
                        <View
                          style={{
                            width: 1,
                            height: 18,
                            backgroundColor: 'rgba(255,255,255,0.22)',
                            marginHorizontal: 2,
                          }}
                        />
                        {populatedCats.map((cat) => {
                          const catActive = placeFilter === cat.key;
                          return (
                            <Pressable
                              key={`fs-cat-${cat.key}`}
                              onPress={() => {
                                triggerLightHaptic();
                                setPlaceFilter(catActive ? 'all' : cat.key);
                              }}
                              style={{
                                paddingHorizontal: 11,
                                paddingVertical: 6,
                                borderRadius: 999,
                                backgroundColor: catActive
                                  ? '#38BDF8'
                                  : 'rgba(12, 14, 20, 0.82)',
                                borderWidth: 1,
                                borderColor: catActive
                                  ? '#7DD3FC'
                                  : 'rgba(255,255,255,0.14)',
                              }}
                            >
                              <ZText
                                weight="bold"
                                style={{
                                  fontSize: 11,
                                  color: catActive ? '#082F49' : '#E2E8F0',
                                }}
                              >
                                {cat.label} · {cat.count}
                              </ZText>
                            </Pressable>
                          );
                        })}
                      </>
                    );
                  })()}
                </ScrollView>
              </View>
            ) : null}

            {/* Airbnb-style Bottom Horizontal Place Cards Carousel */}
            <View
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                bottom: 44,
                left: 0,
                right: 0,
                zIndex: 45,
              }}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 14, gap: 10 }}
              >
                {filteredPlaces.map((place) => {
                  const selected = selectedPlaceId === place.id;
                  return (
                    <View
                      key={`fs-card-${place.id}`}
                      style={{
                        width: 276,
                        borderRadius: 22,
                        padding: 12,
                        backgroundColor: 'rgba(12, 14, 20, 0.92)',
                        borderWidth: 1.5,
                        borderColor: selected ? '#10B981' : 'rgba(255, 255, 255, 0.14)',
                        gap: 8,
                      }}
                    >
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          setCustomGpsCenter(null);
                          setSelectedPlaceId(place.id);
                          setCityKey(place.city);
                        }}
                        className="flex-row items-center gap-2.5"
                      >
                        {place.coverImageUrl ? (
                          <Image
                            source={{ uri: place.coverImageUrl }}
                            style={{
                              width: 46,
                              height: 46,
                              borderRadius: 12,
                              backgroundColor: CATEGORY_COLOR[place.category],
                            }}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={{
                              width: 46,
                              height: 46,
                              borderRadius: 12,
                              backgroundColor: CATEGORY_COLOR[place.category],
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {renderCategoryGlyph(place.category, 16, '#FFFFFF')}
                          </View>
                        )}
                        <View className="flex-1">
                          <ZText
                            weight="bold"
                            style={{ color: '#FFFFFF', fontSize: 13 }}
                            numberOfLines={1}
                          >
                            {place.title}
                          </ZText>
                          <ZText
                            weight="medium"
                            style={{ color: '#94A3B8', fontSize: 11 }}
                            numberOfLines={1}
                          >
                            {place.city} · {place.neighborhood}
                          </ZText>
                          <View className="flex-row items-center gap-1 mt-0.5">
                            <Star size={10} color="#FBBF24" fill="#FBBF24" />
                            <ZText weight="bold" tabular style={{ color: '#FDE68A', fontSize: 10 }}>
                              {(place.rating ?? 4.7).toFixed(1)}
                            </ZText>
                            <ZText weight="medium" style={{ color: '#94A3B8', fontSize: 10 }}>
                              · {place.priceLevel ?? '₺₺'}
                            </ZText>
                          </View>
                        </View>
                      </Pressable>

                      <View className="flex-row items-center justify-between pt-1.5 border-t border-white/10">
                        <ZText weight="bold" tabular style={{ color: '#34D399', fontSize: 11 }}>
                          ~{formatMinorUnits(place.estimatedCostMinor, 'TRY', 'tr-TR')}
                        </ZText>
                        <View className="flex-row items-center gap-1.5">
                          <Pressable
                            onPress={() => {
                              triggerLightHaptic();
                              setMapFullscreen(false);
                              router.push({
                                pathname: '/place/[id]',
                                params: { id: place.id },
                              });
                            }}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 999,
                              backgroundColor: 'rgba(255, 255, 255, 0.10)',
                              borderWidth: 1,
                              borderColor: 'rgba(255, 255, 255, 0.16)',
                            }}
                          >
                            <ZText weight="bold" style={{ color: '#FFFFFF', fontSize: 10 }}>
                              Detay
                            </ZText>
                          </Pressable>

                          <Pressable
                            onPress={() => handleAddPlaceToRoute(place)}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              borderRadius: 999,
                              backgroundColor: 'rgba(16, 185, 129, 0.18)',
                              borderWidth: 1,
                              borderColor: 'rgba(52, 211, 153, 0.35)',
                            }}
                          >
                            <ZText weight="bold" style={{ color: '#6EE7B7', fontSize: 10 }}>
                              Rotaya Ekle
                            </ZText>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
