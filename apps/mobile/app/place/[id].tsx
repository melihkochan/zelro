import { formatMinorUnits, type PlaceCategory } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Avatar,
  Button,
  Card,
  Chip,
  InputGroup,
  ScrollShadow,
  Surface,
} from 'heroui-native';
import {
  ArrowLeft,
  Camera,
  Check,
  Clock,
  Coffee,
  Compass,
  Copy,
  ExternalLink,
  Film,
  Globe,
  MapPin,
  Navigation,
  Plus,
  Share2,
  Sparkles,
  Star,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  View,
} from 'react-native';
import { useUniwind } from 'uniwind';
import {
  MotionCard,
  SpecularHighlight,
} from '@/components/motion/MotionPrimitives';
import { NotFoundGlitch } from '@/components/motion/NotFoundGlitch';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import {
  CATEGORY_COLOR,
  renderCategoryGlyph,
} from '@/features/explore/components/map-shared';
import { ZelroVectorMap } from '@/features/explore/components/ZelroVectorMap';
import {
  type PlaceTipItem,
  type PreviewMember,
  type SharedMemory,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { GroupMemoriesWall } from '@/features/memories/components/GroupMemoriesWall';
import { MemoryLightboxModal } from '@/features/memories/components/MemoryLightboxModal';
import { copyToClipboard } from '@/lib/clipboard';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  cafe: 'Kafe & Kahve',
  restaurant: 'Restoran & Lezzet',
  photo_spot: 'Fotoğraf & Teras',
  nature: 'Doğa & Parkur',
  landmark: 'Simge & Tekne',
  hotel: 'Konaklama',
  nightlife: 'Gece & Kokteyl',
};

const SOURCE_PLATFORM_LABEL: Record<string, string> = {
  instagram: 'Instagram Reel',
  tiktok: 'TikTok Video',
  youtube: 'YouTube Shorts',
  maps: 'Harita Konumu',
  manual: 'Zelro Özel Pin',
};

const TIP_KIND_META: Record<
  PlaceTipItem['kind'],
  { label: string; color: string; bg: string }
> = {
  drink: { label: 'Şu İçilir', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' },
  eat: { label: 'Şu Yenir', color: '#FB7185', bg: 'rgba(251, 113, 133, 0.14)' },
  do: { label: 'Bu Yapılır', color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.14)' },
  tip: { label: 'İpucu', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)' },
};

function renderTipKindIcon(kind: PlaceTipItem['kind'], color: string) {
  switch (kind) {
    case 'drink':
      return <Coffee size={16} color={color} />;
    case 'eat':
      return <Utensils size={16} color={color} />;
    case 'do':
      return <Compass size={16} color={color} />;
    case 'tip':
    default:
      return <Sparkles size={16} color={color} />;
  }
}

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const places = useDemoWorkspaceStore((s) => s.places);
  const groups = useDemoWorkspaceStore((s) => s.groups);
  const tripStops = useDemoWorkspaceStore((s) => s.tripStops);
  const knownUsers = useDemoWorkspaceStore((s) => s.knownUsers);
  const currentUserId = useDemoWorkspaceStore((s) => s.currentUserId);
  const currentUser = useDemoWorkspaceStore((s) => s.currentUser);
  const addSavedPlaceToGroupTrip = useDemoWorkspaceStore(
    (s) => s.addSavedPlaceToGroupTrip,
  );
  const addPlaceTip = useDemoWorkspaceStore((s) => s.addPlaceTip);
  const placeCollections = useDemoWorkspaceStore((s) => s.placeCollections);
  const togglePlaceVisitStatus = useDemoWorkspaceStore((s) => s.togglePlaceVisitStatus);
  const togglePlaceCollection = useDemoWorkspaceStore((s) => s.togglePlaceCollection);
  const openSheet = useDemoWorkspaceStore((s) => s.openSheet);
  const showToast = useDemoWorkspaceStore((s) => s.showToast);

  const place = useMemo(
    () => places.find((item) => item.id === id) ?? places[0],
    [places, id],
  );

  const gallery = useMemo(() => {
    if (!place) return [];
    const base = place.galleryImages && place.galleryImages.length > 0
      ? place.galleryImages
      : place.coverImageUrl
        ? [place.coverImageUrl]
        : [];
    return Array.from(new Set(base));
  }, [place]);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [heroImageError, setHeroImageError] = useState(false);
  const [viewerGalleryId, setViewerGalleryId] = useState<string | null>(null);

  useEffect(() => {
    setActivePhotoIndex(0);
    setHeroImageError(false);
  }, [place?.id]);

  const activePhotoUrl = gallery[activePhotoIndex] ?? place?.coverImageUrl ?? null;

  const defaultGroupId =
    groups.find((g) => g.type === 'trip')?.id ?? groups[0]?.id ?? '';
  const [selectedGroupId, setSelectedGroupId] = useState(defaultGroupId);
  const [selectedDay, setSelectedDay] = useState(1);

  const [tipFormOpen, setTipFormOpen] = useState(false);
  const [tipKind, setTipKind] = useState<PlaceTipItem['kind']>('tip');
  const [tipTitle, setTipTitle] = useState('');
  const [tipDesc, setTipDesc] = useState('');

  if (!place) {
    return (
      <ScreenContainer className="justify-center px-4">
        <NotFoundGlitch
          code="404"
          title="Mekan bulunamadı"
          description="Bu mekan kaydı kaldırılmış veya bağlantı geçersiz."
          homeLabel="Keşfe Dön"
          onHome={() => router.replace('/explore')}
        />
      </ScreenContainer>
    );
  }

  const galleryAsMemories: SharedMemory[] = gallery.map((url, idx) => ({
    id: `${place.id}-gal-${idx}`,
    placeId: place.id,
    placeTitle: place.title,
    city: place.city,
    authorUserId: place.savedByUserId,
    photoUrl: url,
    caption: `${place.title} · Fotoğraf ${idx + 1}`,
    mood: 'keyifli',
    takenAtLabel: place.savedAt,
    locationLabel: `${place.neighborhood} · ${place.city}`,
    aspect: 'wide',
    reactions: [],
  }));
  const activeViewerMemory = viewerGalleryId
    ? galleryAsMemories.find((m) => m.id === viewerGalleryId) ?? null
    : null;

  const accentColor = CATEGORY_COLOR[place.category];

  const saverMember: PreviewMember =
    place.savedByUserId === currentUserId
      ? {
          userId: currentUserId,
          publicId: currentUser.publicId,
          firstName: currentUser.firstName,
          lastName: currentUser.lastName,
          username: currentUser.username,
          role: 'owner',
          avatarColors: ['#10B981', '#0D9488'],
          avatarUrl: currentUser.avatarUrl,
        }
      : knownUsers.find((u) => u.userId === place.savedByUserId) ?? {
          userId: place.savedByUserId,
          publicId: 'ZLR#0000',
          firstName: 'Zelro',
          lastName: 'Gezgin',
          username: 'zelro',
          role: 'member',
          avatarColors: ['#6366F1', '#8B5CF6'],
        };

  const linkedStops = tripStops.filter(
    (s) => s.title.toLowerCase() === place.title.toLowerCase(),
  );

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];

  const handleOpenExternal = async (url: string, label: string) => {
    try {
      triggerLightHaptic();
      await Linking.openURL(url);
    } catch {
      await copyToClipboard(url);
      showToast(`${label} bağlantısı panoya kopyalandı`, 'info');
    }
  };

  const handleSharePlace = async () => {
    triggerLightHaptic();
    const summaryText = `${place.title} (${place.city} · ${place.neighborhood}) — ${place.aiSummary}\n${place.socialLinks?.googleMaps ?? place.sourceUrl}`;
    try {
      await Share.share({ title: place.title, message: summaryText });
    } catch {
      await copyToClipboard(summaryText);
      showToast('Mekan özeti panoya kopyalandı', 'success');
    }
  };

  const handleOpenAddMemory = () => {
    triggerLightHaptic();
    openSheet({
      type: 'add-memory',
      defaultPlaceId: place.id,
      defaultGroupId: selectedGroup?.id,
    });
  };

  const handleSaveTip = () => {
    const cleanTitle = tipTitle.trim();
    const cleanDesc = tipDesc.trim();
    if (!cleanTitle) {
      showToast('Öneri başlığı yazmalısın', 'warning');
      return;
    }
    addPlaceTip(place.id, {
      kind: tipKind,
      title: cleanTitle,
      description: cleanDesc || 'Kullanıcı önerisi olarak eklendi.',
    });
    setTipTitle('');
    setTipDesc('');
    setTipFormOpen(false);
    triggerSuccessHaptic();
    showToast('Mekan önerin eklendi', 'success');
  };

  const coordsText = `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`;
  const mapsDirectionsUrl =
    place.socialLinks?.googleMaps ??
    `https://maps.google.com/?q=${place.latitude},${place.longitude}`;

  return (
    <ScreenContainer scrollable>
      {/* Top Bar (Uniform h-9 Height & Alignment) */}
      <View className="flex-row items-center justify-between">
        <SpringPressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/explore');
            }
          }}
          className="h-9 flex-row items-center gap-1.5 rounded-full bg-surface border border-border px-3.5"
        >
          <ArrowLeft size={15} color={isLight ? '#0F172A' : '#F8FAFC'} />
          <ZText weight="semibold" className="text-xs text-foreground">
            Geri
          </ZText>
        </SpringPressable>

        <View className="flex-row items-center gap-2">
          <SpringPressable
            onPress={() => {
              triggerSuccessHaptic();
              togglePlaceVisitStatus(place.id);
              showToast(
                place.visitStatus === 'visited'
                  ? 'Gidilecek olarak güncellendi'
                  : 'Gidildi ✓ olarak işaretlendi',
                'success',
              );
            }}
            className="h-9 flex-row items-center gap-1 rounded-full px-3 border"
            style={{
              backgroundColor:
                place.visitStatus === 'visited'
                  ? '#10B981'
                  : isLight
                    ? '#FFFFFF'
                    : 'rgba(255,255,255,0.06)',
              borderColor:
                place.visitStatus === 'visited'
                  ? '#10B981'
                  : isLight
                    ? 'rgba(15,23,42,0.10)'
                    : 'rgba(255,255,255,0.12)',
            }}
          >
            {place.visitStatus === 'visited' ? (
              <Check size={13} color="#03150E" />
            ) : null}
            <ZText
              weight="bold"
              style={{
                fontSize: 11,
                color:
                  place.visitStatus === 'visited'
                    ? '#03150E'
                    : isLight
                      ? '#0F172A'
                      : '#E2E8F0',
              }}
            >
              {place.visitStatus === 'visited' ? 'Gidildi' : 'Gidilecek'}
            </ZText>
          </SpringPressable>

          <View
            className="h-9 flex-row items-center gap-1.5 rounded-full px-3"
            style={{
              backgroundColor: isLight
                ? 'rgba(16, 185, 129, 0.12)'
                : 'rgba(16, 185, 129, 0.16)',
              borderWidth: 1,
              borderColor: isLight
                ? 'rgba(16, 185, 129, 0.28)'
                : 'rgba(52, 211, 153, 0.30)',
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                backgroundColor: accentColor,
              }}
            />
            <ZText
              weight="bold"
              style={{
                fontSize: 12,
                color: isLight ? '#047857' : '#6EE7B7',
              }}
            >
              {CATEGORY_LABEL[place.category]}
            </ZText>
          </View>

          <SpringPressable
            onPress={() => void handleSharePlace()}
            accessibilityLabel="Mekanı Paylaş"
            className="h-9 w-9 rounded-full bg-surface border border-border items-center justify-center"
          >
            <Share2 size={15} color={isLight ? '#0F172A' : '#F8FAFC'} />
          </SpringPressable>
        </View>
      </View>

      {/* Hero Photo Gallery (Tap to open ImageViewer Lightbox) */}
      <MotionCard index={0}>
        <Pressable
          onPress={() => {
            if (galleryAsMemories[activePhotoIndex]) {
              triggerLightHaptic();
              setViewerGalleryId(galleryAsMemories[activePhotoIndex]!.id);
            }
          }}
          className="rounded-3xl overflow-hidden border border-border bg-surface relative"
          style={{ height: 248 }}
        >
          {activePhotoUrl && !heroImageError ? (
            <Image
              source={{ uri: activePhotoUrl }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
              onError={() => setHeroImageError(true)}
            />
          ) : (
            <LinearGradient
              colors={[`${accentColor}55`, isLight ? '#E2E8F0' : '#0B0F17']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: '100%',
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {renderCategoryGlyph(place.category, 52, accentColor)}
            </LinearGradient>
          )}

          {/* Top Floating Badges */}
          <View
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(10, 12, 18, 0.78)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
              }}
            >
              <Star size={12} color="#FBBF24" fill="#FBBF24" />
              <ZText weight="bold" tabular style={{ color: '#FFFFFF', fontSize: 12 }}>
                {(place.rating ?? 4.8).toFixed(1)}
              </ZText>
              <ZText weight="medium" style={{ color: '#CBD5E1', fontSize: 11 }}>
                · {place.priceLevel ?? '₺₺'}
              </ZText>
            </View>

            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(10, 12, 18, 0.78)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
              }}
            >
              <ZText weight="semibold" style={{ color: '#6EE7B7', fontSize: 11 }}>
                {gallery.length} Fotoğraf · Büyütmek için dokun
              </ZText>
            </View>
          </View>

          {/* Bottom Gradient Title Overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(5, 7, 11, 0.88)', 'rgba(5, 7, 11, 0.96)']}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 16,
              paddingTop: 32,
              paddingBottom: 14,
            }}
          >
            <View className="flex-row items-center gap-1.5 mb-1">
              <MapPin size={12} color="#34D399" />
              <ZText weight="semibold" style={{ color: '#6EE7B7', fontSize: 12 }}>
                {place.city} · {place.neighborhood}
              </ZText>
            </View>
            <ZText weight="extrabold" style={{ color: '#FFFFFF', fontSize: 22 }}>
              {place.title}
            </ZText>
          </LinearGradient>
        </Pressable>

        {/* Unified Gallery Strip + 4-Column Quick Action Dock */}
        <View className="mt-3 rounded-3xl bg-surface border border-border p-3 gap-3">
          <ScrollShadow orientation="horizontal" size={20}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row items-center gap-2">
                {gallery.map((uri, idx) => {
                  const active = idx === activePhotoIndex;
                  return (
                    <Pressable
                      key={`${uri}-${idx}`}
                      onPress={() => {
                        triggerLightHaptic();
                        setHeroImageError(false);
                        setActivePhotoIndex(idx);
                      }}
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 14,
                        overflow: 'hidden',
                        borderWidth: active ? 2 : 1,
                        borderColor: active ? '#10B981' : 'rgba(148, 163, 184, 0.25)',
                      }}
                    >
                      <Image
                        source={{ uri }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    </Pressable>
                  );
                })}

                <SpringPressable
                  onPress={handleOpenAddMemory}
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 14,
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: 'rgba(52, 211, 153, 0.45)',
                    backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                  }}
                >
                  <Camera size={16} color="#10B981" />
                  <ZText weight="bold" style={{ fontSize: 9, color: '#10B981' }}>
                    Ekle
                  </ZText>
                </SpringPressable>
              </View>
            </ScrollView>
          </ScrollShadow>

          <View className="h-[1px] bg-border" />

          <View className="flex-row gap-2">
            {[
              {
                id: 'directions',
                label: 'Yol Tarifi',
                bg: 'rgba(16, 185, 129, 0.14)',
                icon: <Navigation size={16} color="#10B981" />,
                onPress: () => void handleOpenExternal(mapsDirectionsUrl, 'Google Maps'),
              },
              {
                id: 'memory',
                label: 'Anı Ekle',
                bg: 'rgba(56, 189, 248, 0.14)',
                icon: <Camera size={16} color="#38BDF8" />,
                onPress: handleOpenAddMemory,
              },
              {
                id: 'share',
                label: 'Paylaş',
                bg: 'rgba(245, 158, 11, 0.14)',
                icon: <Share2 size={16} color="#F59E0B" />,
                onPress: () => void handleSharePlace(),
              },
              {
                id: 'route',
                label: 'Rotaya Ekle',
                bg: 'rgba(168, 85, 247, 0.14)',
                icon: <Compass size={16} color="#A855F7" />,
                onPress: () => {
                  if (!selectedGroup) {
                    openSheet({ type: 'create-group', defaultType: 'trip' });
                    return;
                  }
                  addSavedPlaceToGroupTrip(place.id, selectedGroup.id, selectedDay);
                  triggerSuccessHaptic();
                  showToast(`${place.title} · ${selectedGroup.name} rotasına eklendi`, 'success');
                },
              },
            ].map((act) => (
              <SpringPressable
                key={act.id}
                accessibilityLabel={act.label}
                onPress={() => {
                  triggerLightHaptic();
                  act.onPress();
                }}
                className="flex-1 items-center gap-1.5 rounded-2xl bg-surface-secondary border border-border py-2.5 px-1"
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    backgroundColor: act.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {act.icon}
                </View>
                <ZText
                  weight="semibold"
                  className="text-[11px] text-foreground text-center"
                  numberOfLines={1}
                >
                  {act.label}
                </ZText>
              </SpringPressable>
            ))}
          </View>
        </View>
      </MotionCard>

      {/* Modern Elevated 3-Column Bento Specs */}
      <MotionCard index={1}>
        <View className="flex-row gap-2.5">
          <View className="flex-1 rounded-3xl bg-surface border border-border p-3.5 justify-between gap-2.5 overflow-hidden relative">
            <SpecularHighlight tintColor="rgba(16, 185, 129, 0.30)" />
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
                <Wallet size={12} color="#10B981" />
              </View>
              <ZText weight="bold" className="text-[10px] text-muted uppercase">
                KİŞİ BAŞI
              </ZText>
            </View>
            <ZText weight="extrabold" tabular className="text-sm text-primary">
              ~{formatMinorUnits(place.estimatedCostMinor, 'TRY', 'tr-TR')}
            </ZText>
          </View>

          <View className="flex-1 rounded-3xl bg-surface border border-border p-3.5 justify-between gap-2.5 overflow-hidden relative">
            <SpecularHighlight tintColor="rgba(245, 158, 11, 0.30)" />
            <View className="flex-row items-center gap-1.5">
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Sparkles size={12} color="#F59E0B" />
              </View>
              <ZText weight="bold" className="text-[10px] text-muted uppercase">
                EN İYİ SAAT
              </ZText>
            </View>
            <ZText weight="bold" className="text-xs text-foreground leading-4" numberOfLines={2}>
              {place.bestTimeLabel ?? 'Gün Batımı'}
            </ZText>
          </View>

          <View className="flex-1 rounded-3xl bg-surface border border-border p-3.5 justify-between gap-2.5 overflow-hidden relative">
            <SpecularHighlight tintColor="rgba(56, 189, 248, 0.30)" />
            <View className="flex-row items-center gap-1.5">
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: 'rgba(56, 189, 248, 0.14)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Clock size={12} color="#38BDF8" />
              </View>
              <ZText weight="bold" className="text-[10px] text-muted uppercase">
                AÇILIŞ SAATİ
              </ZText>
            </View>
            <ZText weight="bold" tabular className="text-xs text-foreground">
              {place.openingHours ?? '09:00 – 22:00'}
            </ZText>
          </View>
        </View>
      </MotionCard>

      {/* Koleksiyon Üyeliği */}
      <View className="gap-1.5">
        <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
          Koleksiyonlar
        </ZText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-1.5">
            {placeCollections.map((col) => {
              const inCol = (place.collectionIds ?? []).includes(col.id);
              return (
                <Pressable
                  key={`pdcol-${col.id}`}
                  onPress={() => {
                    triggerLightHaptic();
                    togglePlaceCollection(place.id, col.id);
                    showToast(
                      inCol
                        ? `${col.name} listesinden çıkarıldı`
                        : `${col.name} koleksiyonuna eklendi`,
                      'info',
                    );
                  }}
                  className="px-3 py-1.5 rounded-full border"
                  style={{
                    backgroundColor: inCol
                      ? '#10B981'
                      : isLight
                        ? '#FFFFFF'
                        : 'rgba(255,255,255,0.05)',
                    borderColor: inCol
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
                      color: inCol ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                    }}
                  >
                    {col.emoji} {col.name} {inCol ? '✓' : '+'}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Editorial Highlights: Buraya Gidilir · Şu İçilir · Bu Yapılır */}
      <MotionCard index={2}>
        <Card className="rounded-3xl bg-surface border border-border overflow-hidden relative">
          <SpecularHighlight tintColor={`${accentColor}55`} />
          <Card.Body className="p-4 gap-3.5">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Card.Title className="text-base">
                  Burada Ne Yapılır &amp; Ne İçilir
                </Card.Title>
                <Card.Description className="text-xs mt-0.5 leading-4">
                  {place.aiSummary}
                </Card.Description>
              </View>
            </View>

            {place.tags && place.tags.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5">
                {place.tags.map((tag) => (
                  <Chip key={tag} variant="soft" color="default" size="sm">
                    <Chip.Label>{tag}</Chip.Label>
                  </Chip>
                ))}
              </View>
            ) : null}

            <View className="gap-2.5">
              {(place.highlights ?? []).map((item) => {
                const meta = TIP_KIND_META[item.kind];
                return (
                  <Surface
                    key={item.id}
                    variant="secondary"
                    className="rounded-2xl border border-border p-3 flex-row items-start gap-3"
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 12,
                        backgroundColor: meta.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {renderTipKindIcon(item.kind, meta.color)}
                    </View>
                    <View className="flex-1 gap-0.5">
                      <ZText
                        weight="bold"
                        style={{ color: meta.color, fontSize: 10 }}
                      >
                        {meta.label.toUpperCase()}
                      </ZText>
                      <ZText weight="bold" className="text-xs text-foreground">
                        {item.title}
                      </ZText>
                      <ZText weight="medium" className="text-xs text-muted leading-4">
                        {item.description}
                      </ZText>
                    </View>
                  </Surface>
                );
              })}
            </View>

            {/* Inline Custom Tip Adder with HeroUI InputGroup */}
            {tipFormOpen ? (
              <Surface variant="secondary" className="rounded-2xl border border-primary/40 p-3.5 gap-2.5">
                <ZText weight="bold" className="text-xs text-foreground">
                  Mekana Kendi Önerini Ekle
                </ZText>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View className="flex-row gap-1.5">
                    {(Object.keys(TIP_KIND_META) as PlaceTipItem['kind'][]).map((k) => {
                      const active = tipKind === k;
                      return (
                        <SpringPressable
                          key={k}
                          onPress={() => setTipKind(k)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 999,
                            backgroundColor: active
                              ? TIP_KIND_META[k].color
                              : 'rgba(148, 163, 184, 0.14)',
                          }}
                        >
                          <ZText
                            weight="bold"
                            style={{
                              fontSize: 11,
                              color: active ? '#04120B' : '#94A3B8',
                            }}
                          >
                            {TIP_KIND_META[k].label}
                          </ZText>
                        </SpringPressable>
                      );
                    })}
                  </View>
                </ScrollView>

                <InputGroup>
                  <InputGroup.Input
                    value={tipTitle}
                    onChangeText={setTipTitle}
                    placeholder="Örn: Buzlu V60 veya Arka Bahçe Masası"
                  />
                </InputGroup>
                <InputGroup>
                  <InputGroup.Input
                    value={tipDesc}
                    onChangeText={setTipDesc}
                    placeholder="Kısa notun (isteğe bağlı)"
                  />
                </InputGroup>

                <View className="flex-row justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => setTipFormOpen(false)}
                  >
                    <Button.Label>Vazgeç</Button.Label>
                  </Button>
                  <Button variant="primary" size="sm" onPress={handleSaveTip}>
                    <Check size={14} color="#03150E" />
                    <Button.Label>Öneriyi Kaydet</Button.Label>
                  </Button>
                </View>
              </Surface>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onPress={() => {
                  triggerLightHaptic();
                  setTipFormOpen(true);
                }}
              >
                <Plus size={14} color="#10B981" />
                <Button.Label>Öneri / İpucu Ekle</Button.Label>
              </Button>
            )}
          </Card.Body>
        </Card>
      </MotionCard>

      {/* Social Media & Source Content */}
      <MotionCard index={3}>
        <Card className="rounded-3xl bg-surface border border-border">
          <Card.Body className="p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-9 w-9 rounded-xl bg-surface-secondary items-center justify-center">
                  <Film size={16} color="#F472B6" />
                </View>
                <View>
                  <Card.Title className="text-sm">
                    Sosyal Medya &amp; Kaynak İçerik
                  </Card.Title>
                  <Card.Description className="text-xs">
                    {SOURCE_PLATFORM_LABEL[place.sourcePlatform] ?? 'Sosyal Pin'} ·{' '}
                    {place.creatorHandle ?? '@zelrokesif'}
                  </Card.Description>
                </View>
              </View>
            </View>

            {place.creatorNote ? (
              <Surface variant="secondary" className="rounded-2xl border border-border p-3">
                <ZText weight="medium" className="text-xs text-foreground leading-4">
                  “{place.creatorNote}”
                </ZText>
              </Surface>
            ) : null}

            <View className="flex-row flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onPress={() => void handleOpenExternal(place.sourceUrl, 'Kaynak içerik')}
              >
                <ExternalLink size={13} color="#10B981" />
                <Button.Label>Kaynak Postu Aç</Button.Label>
              </Button>

              {place.socialLinks?.instagram ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    void handleOpenExternal(place.socialLinks!.instagram!, 'Instagram')
                  }
                >
                  <Camera size={13} color="#F472B6" />
                  <Button.Label>Instagram</Button.Label>
                </Button>
              ) : null}

              {place.socialLinks?.tiktok ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    void handleOpenExternal(place.socialLinks!.tiktok!, 'TikTok')
                  }
                >
                  <Film size={13} color="#38BDF8" />
                  <Button.Label>TikTok</Button.Label>
                </Button>
              ) : null}

              {place.socialLinks?.website ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    void handleOpenExternal(place.socialLinks!.website!, 'Web sitesi')
                  }
                >
                  <Globe size={13} color="#34D399" />
                  <Button.Label>Web</Button.Label>
                </Button>
              ) : null}
            </View>
          </Card.Body>
        </Card>
      </MotionCard>

      {/* Location, Address & Mini Vector Map */}
      <MotionCard index={4}>
        <Card className="rounded-3xl bg-surface border border-border">
          <Card.Body className="p-4 gap-3">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1 gap-1">
                <Card.Title className="text-sm">
                  Konum &amp; Yol Tarifi
                </Card.Title>
                <Card.Description className="text-xs leading-4">
                  {place.address ?? `${place.neighborhood}, ${place.city}`}
                </Card.Description>
              </View>

              <SpringPressable
                onPress={async () => {
                  await copyToClipboard(coordsText);
                  triggerSuccessHaptic();
                  showToast(`Koordinat kopyalandı: ${coordsText}`, 'info');
                }}
                className="flex-row items-center gap-1 rounded-full bg-surface-secondary border border-border px-2.5 py-1.5"
              >
                <Copy size={11} color="#94A3B8" />
                <ZText weight="semibold" tabular className="text-[10px] text-muted">
                  {coordsText}
                </ZText>
              </SpringPressable>
            </View>

            <ZelroVectorMap
              places={[place]}
              friends={[]}
              selectedPlaceId={place.id}
              center={[place.longitude, place.latitude]}
              zoom={14.5}
              height={185}
            />

            <Button
              variant="primary"
              onPress={() => void handleOpenExternal(mapsDirectionsUrl, 'Google Maps')}
            >
              <Navigation size={15} color="#03150E" />
              <Button.Label>Haritada Yol Tarifi Al</Button.Label>
            </Button>
          </Card.Body>
        </Card>
      </MotionCard>

      {/* Saver Badge & Place Memories Masonry Wall */}
      <MotionCard index={5}>
        <View className="gap-3">
          <Surface variant="secondary" className="rounded-3xl border border-border p-3.5 flex-row items-center justify-between gap-3">
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/user/[id]',
                  params: { id: saverMember.userId },
                })
              }
              className="flex-row items-center gap-3 flex-1"
            >
              <Avatar size="md" alt={`${saverMember.firstName} ${saverMember.lastName}`} variant="soft" color="accent">
                {saverMember.avatarUrl ? (
                  <Avatar.Image source={{ uri: saverMember.avatarUrl }} />
                ) : null}
                <Avatar.Fallback>
                  {`${saverMember.firstName[0] ?? ''}${saverMember.lastName[0] ?? ''}`.toUpperCase()}
                </Avatar.Fallback>
              </Avatar>
              <View className="flex-1">
                <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                  {saverMember.firstName} {saverMember.lastName}
                </ZText>
                <ZText weight="medium" className="text-xs text-muted" numberOfLines={1}>
                  @{saverMember.username} · {place.savedAt} kaydetti
                </ZText>
              </View>
            </Pressable>

            <Chip variant="soft" color="success" size="sm">
              <Chip.Label>Doğrulanmış Pin</Chip.Label>
            </Chip>
          </Surface>

          <GroupMemoriesWall
            placeId={place.id}
            defaultGroupId={selectedGroup?.id}
          />
        </View>
      </MotionCard>

      {/* Group Trip Route & Expense Link */}
      <MotionCard index={6}>
        <View className="rounded-3xl bg-surface border border-border p-4 gap-3.5">
          <View>
            <ZText weight="extrabold" className="text-base text-foreground">
              Grup Rotasına & Harcamaya Bağla
            </ZText>
            <ZText weight="medium" className="text-xs text-muted mt-0.5">
              Seçtiğin grubun gezi gününe ekle veya mekan harcamasını ortak kasaya gir
            </ZText>
          </View>

          {groups.length === 0 ? (
            <View className="rounded-2xl bg-surface-secondary border border-border p-4 items-center gap-2.5">
              <ZText weight="medium" className="text-xs text-muted text-center">
                Bu mekanı bir gezi rotasına bağlamak için önce grup oluşturmalısın.
              </ZText>
              <Button
                variant="primary"
                size="sm"
                onPress={() => openSheet({ type: 'create-group', defaultType: 'trip' })}
              >
                <Button.Label>Grup Oluştur</Button.Label>
              </Button>
            </View>
          ) : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {groups.map((grp) => {
                    const active = grp.id === selectedGroup?.id;
                    return (
                      <SpringPressable
                        key={grp.id}
                        onPress={() => {
                          triggerLightHaptic();
                          setSelectedGroupId(grp.id);
                        }}
                        className={`rounded-full px-3.5 py-2 border ${
                          active
                            ? 'bg-accent border-accent'
                            : 'bg-surface-secondary border-border'
                        }`}
                      >
                        <ZText
                          weight="bold"
                          style={active ? { color: '#03150E', fontSize: 12 } : { fontSize: 12 }}
                          className={active ? '' : 'text-foreground'}
                        >
                          {grp.name}
                        </ZText>
                      </SpringPressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View className="flex-row items-center gap-2">
                {[1, 2, 3].map((day) => {
                  const active = selectedDay === day;
                  return (
                    <SpringPressable
                      key={day}
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedDay(day);
                      }}
                      className={`flex-1 rounded-2xl py-2 items-center border ${
                        active
                          ? 'bg-primary/15 border-primary'
                          : 'bg-surface-secondary border-border'
                      }`}
                    >
                      <ZText
                        weight="bold"
                        className={`text-xs ${active ? 'text-primary' : 'text-muted'}`}
                      >
                        {day}. Gün
                      </ZText>
                    </SpringPressable>
                  );
                })}
              </View>

              {linkedStops.length > 0 ? (
                <View className="rounded-2xl bg-surface-secondary border border-border px-3 py-2 flex-row items-center gap-2">
                  <Check size={14} color="#10B981" />
                  <ZText weight="semibold" className="text-xs text-muted flex-1">
                    {linkedStops.length} grup rotasında zaten kayıtlı (
                    {linkedStops.map((s) => `${s.dayNumber}. Gün`).join(', ')})
                  </ZText>
                </View>
              ) : null}

              <View className="flex-row gap-2.5">
                <View className="flex-1">
                  <Button
                    variant="primary"
                    onPress={() => {
                      if (!selectedGroup) return;
                      addSavedPlaceToGroupTrip(place.id, selectedGroup.id, selectedDay);
                      triggerSuccessHaptic();
                      showToast(
                        `${place.title} · ${selectedGroup.name} (${selectedDay}. Gün) rotasına eklendi`,
                        'success',
                      );
                    }}
                  >
                    <Compass size={15} color="#03150E" />
                    <Button.Label>Rotaya Ekle</Button.Label>
                  </Button>
                </View>
                <View className="flex-1">
                  <Button
                    variant="secondary"
                    onPress={() => {
                      triggerLightHaptic();
                      openSheet({
                        type: 'add-expense',
                        defaultGroupId: selectedGroup?.id,
                      });
                    }}
                  >
                    <Wallet size={15} color="#10B981" />
                    <Button.Label>Harcama Gir</Button.Label>
                  </Button>
                </View>
              </View>
            </>
          )}
        </View>
      </MotionCard>

      <MemoryLightboxModal
        memory={activeViewerMemory}
        memories={galleryAsMemories}
        onSelectMemory={(nextId) => setViewerGalleryId(nextId)}
        onClose={() => setViewerGalleryId(null)}
      />
    </ScreenContainer>
  );
}
