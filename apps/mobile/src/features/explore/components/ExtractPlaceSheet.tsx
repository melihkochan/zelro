import {
  detectSocialSource,
  formatMinorUnits,
  type PlaceCategory,
} from '@zelro/shared';
import { router } from 'expo-router';
import { Alert, Button, Chip, CloseButton, InputGroup, SkeletonGroup } from 'heroui-native';
import { Link2, MapPin } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';
import {
  ReasoningText,
  ThinkingShimmer,
} from '@/components/motion/AgentLoadingStates';
import { BeuiLoader } from '@/components/motion/BeuiLoader';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import {
  normalizeForCoordMatch,
  resolveTurkishCoords,
} from '@/features/explore/components/turkish-coords';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

type PlaceSheetMode = 'manual' | 'link';

const CATEGORY_OPTIONS: Array<{ key: PlaceCategory; label: string }> = [
  { key: 'nature', label: 'Doğa' },
  { key: 'cafe', label: 'Kafe' },
  { key: 'restaurant', label: 'Restoran' },
  { key: 'photo_spot', label: 'Fotoğraf' },
  { key: 'landmark', label: 'Rota' },
  { key: 'hotel', label: 'Konaklama' },
  { key: 'nightlife', label: 'Gece' },
];

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  cafe: 'Kafe',
  restaurant: 'Restoran',
  nature: 'Doğa',
  nightlife: 'Gece',
  hotel: 'Konaklama',
  landmark: 'Rota',
  photo_spot: 'Fotoğraf',
};

function parsePlaceFromUrl(cleanUrl: string): {
  title: string;
  city: string;
  neighborhood: string;
  category: PlaceCategory;
  aiSummary: string;
  estimatedCostMinor: number;
} {
  const lower = normalizeForCoordMatch(cleanUrl);
  const pathParts = cleanUrl
    .replace(/^https?:\/\//i, '')
    .split(/[/?&#]+/)
    .filter((p) => p && !p.includes('.') && p !== 'reel' && p !== 'video' && p !== 'p');
  const slug = pathParts[pathParts.length - 1] ?? 'kesif-noktasi';
  const prettyTitle = slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || 'Kaydedilen Mekan';

  let city = 'İstanbul';
  let neighborhood = 'Merkez';
  let category: PlaceCategory = 'landmark';

  if (lower.includes('akcakoca')) {
    city = 'Düzce';
    neighborhood = 'Akçakoca';
  } else if (lower.includes('duzce')) {
    city = 'Düzce';
    neighborhood = 'Merkez';
  } else if (lower.includes('ankara')) {
    city = 'Ankara';
    neighborhood = 'Çankaya';
  } else if (lower.includes('izmir')) {
    city = 'İzmir';
    neighborhood = 'Alsancak';
  } else if (lower.includes('antalya')) {
    city = 'Antalya';
    neighborhood = 'Kaleiçi';
  }

  if (lower.includes('kafe') || lower.includes('kahve') || lower.includes('cafe')) {
    category = 'cafe';
  } else if (lower.includes('balik') || lower.includes('restoran') || lower.includes('yemek')) {
    category = 'restaurant';
  } else if (lower.includes('kale') || lower.includes('magara') || lower.includes('plaj') || lower.includes('selale')) {
    category = 'nature';
  } else if (lower.includes('teras') || lower.includes('manzara')) {
    category = 'photo_spot';
  }

  return {
    title: prettyTitle,
    city,
    neighborhood,
    category,
    aiSummary: 'Paylaşılan bağlantıdan mekan başlığı, konum ve tahmini kişi başı bütçe çıkarıldı.',
    estimatedCostMinor: 25_000,
  };
}

export function ExtractPlaceSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    groups,
    placeCollections,
    extractAndSavePlace,
    showToast,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'extract-place';
  const defaultGroupId =
    activeSheet?.type === 'extract-place' ? activeSheet.defaultGroupId : undefined;
  const initialUrl =
    activeSheet?.type === 'extract-place' ? activeSheet.initialUrl : undefined;

  const [mode, setMode] = useState<PlaceSheetMode>('manual');
  const [url, setUrl] = useState('');
  const [stage, setStage] = useState<'input' | 'parsing' | 'preview'>('input');

  const [title, setTitle] = useState('');
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [category, setCategory] = useState<PlaceCategory>('nature');
  const [costMajorInput, setCostMajorInput] = useState('');
  const [aiSummary, setAiSummary] = useState('');

  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId ?? '');
  const [dayNumber, setDayNumber] = useState<number>(1);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('col-wishlist');

  useEffect(() => {
    if (isOpen) {
      setSelectedGroupId(defaultGroupId ?? groups[0]?.id ?? '');
      setDayNumber(1);
      setSelectedCollectionId(placeCollections[0]?.id ?? 'col-wishlist');
      if (initialUrl) {
        setMode('link');
        setUrl(initialUrl);
      } else {
        setMode('manual');
        setUrl('');
      }
      setStage('input');
      setTitle('');
      setCity('');
      setNeighborhood('');
      setCategory('nature');
      setCostMajorInput('');
      setAiSummary('');
    }
  }, [isOpen, defaultGroupId, initialUrl, groups]);

  if (!isOpen) return null;

  const handleParse = () => {
    triggerLightHaptic();
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    setStage('parsing');
    const parsed = parsePlaceFromUrl(cleanUrl);
    setTimeout(() => {
      setTitle(parsed.title);
      setCity(parsed.city);
      setNeighborhood(parsed.neighborhood);
      setCategory(parsed.category);
      setCostMajorInput(String(Math.round(parsed.estimatedCostMinor / 100)));
      setAiSummary(parsed.aiSummary);
      setStage('preview');
      triggerSuccessHaptic();
    }, 420);
  };

  const handleSave = () => {
    const cleanTitle = title.trim();
    const cleanCity = city.trim();
    if (cleanTitle.length < 2 || cleanCity.length < 2) return;

    const cleanNeighborhood = neighborhood.trim() || 'Merkez';
    const numericCost = Number(costMajorInput.replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
    const estimatedCostMinor = Math.max(0, Math.round(numericCost * 100));
    const coords = resolveTurkishCoords(cleanCity, cleanNeighborhood, cleanTitle);
    const resolvedUrl =
      mode === 'link' && url.trim()
        ? url.trim()
        : `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;

    const saved = extractAndSavePlace({
      url: resolvedUrl,
      title: cleanTitle,
      city: cleanCity,
      neighborhood: cleanNeighborhood,
      category,
      aiSummary:
        aiSummary.trim() ||
        `${cleanCity} · ${cleanNeighborhood} rotası için kaydedilen ${CATEGORY_LABEL[category].toLowerCase()} noktası.`,
      estimatedCostMinor,
      latitude: coords.latitude,
      longitude: coords.longitude,
      groupId: selectedGroupId || undefined,
      dayNumber,
      collectionIds: selectedCollectionId ? [selectedCollectionId] : ['col-wishlist'],
    });
    triggerSuccessHaptic();
    showToast(
      selectedGroupId
        ? `${saved.title} haritaya pinlendi ve grup rotasına eklendi`
        : `${saved.title} haritana pinlendi`,
      'success',
    );
    if (!defaultGroupId) {
      router.push('/(tabs)/explore');
    }
  };

  const platform = detectSocialSource(url || 'https://maps.google.com/');
  const canSaveManual = title.trim().length >= 2 && city.trim().length >= 2;

  return (
    <AnimatedSheet
      visible={isOpen}
      onClose={closeSheet}
      specularColor="rgba(167, 139, 250, 0.45)"
    >
      {/* Compact Header */}
      <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
        <View>
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Mekan &amp; Durak Ekle
          </ZText>
          <ZText weight="medium" className="text-xs text-muted">
            Haritana pinle ve istersen grup rotana bağla
          </ZText>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      {/* Segmented Mode Switch: Manuel Ekle | Linkten Çıkar */}
      <View className="flex-row gap-1.5 rounded-full bg-surface-secondary border border-border p-1">
        {(
          [
            { id: 'manual', label: 'Manuel Ekle' },
            { id: 'link', label: 'Linkten Çıkar' },
          ] as const
        ).map((item) => {
          const active = mode === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                triggerLightHaptic();
                setMode(item.id);
                setStage('input');
              }}
              className="flex-1 py-1.5 rounded-full items-center"
              style={{
                backgroundColor: active ? '#10B981' : 'transparent',
              }}
            >
              <ZText
                weight="bold"
                style={{
                  fontSize: 12,
                  color: active ? '#03150E' : isLight ? '#475569' : '#94A3B8',
                }}
              >
                {item.label}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {mode === 'link' ? (
        <View className="gap-2.5">
          <InputGroup>
            <InputGroup.Prefix isDecorative>
              <Link2 size={15} color="#A78BFA" />
            </InputGroup.Prefix>
            <InputGroup.Input
              value={url}
              onChangeText={(text) => {
                setUrl(text);
                if (stage === 'preview') setStage('input');
              }}
              placeholder="https://instagram.com/reel/... veya Maps linki"
              autoCapitalize="none"
            />
          </InputGroup>

          {stage === 'parsing' ? (
            <View className="gap-3">
              <Alert status="accent" className="rounded-2xl">
                <Alert.Indicator>
                  <BeuiLoader variant="random" size={18} color="#A78BFA" />
                </Alert.Indicator>
                <Alert.Content>
                  <ThinkingShimmer color="#A78BFA">
                    Video &amp; Konum Çözümleniyor
                  </ThinkingShimmer>
                  <View className="pt-0.5">
                    <ReasoningText
                      phrases={[
                        'Bağlantı çözülüyor',
                        'Konum çıkarılıyor',
                        'Öneriler hazırlanıyor',
                      ]}
                      variant="swap"
                      color="#A78BFA"
                    />
                  </View>
                </Alert.Content>
              </Alert>
              <SkeletonGroup isLoading variant="shimmer" className="rounded-3xl bg-surface-secondary border border-border p-4 gap-3">
                <SkeletonGroup.Item className="h-5 w-3/4 rounded-lg" />
                <SkeletonGroup.Item className="h-3.5 w-1/2 rounded-md" />
              </SkeletonGroup>
            </View>
          ) : null}

          {stage === 'input' ? (
            <Button
              variant="primary"
              size="lg"
              isDisabled={url.trim().length < 5}
              onPress={handleParse}
            >
              <Link2 size={16} color="#03150E" />
              <Button.Label>Bağlantıdan Mekanı Çıkar</Button.Label>
            </Button>
          ) : null}
        </View>
      ) : null}

      {mode === 'manual' || stage === 'preview' ? (
        <Animated.View
          entering={mode === 'link' ? FadeInDown.springify().damping(18).stiffness(210) : undefined}
          style={{ gap: 11 }}
        >
          {mode === 'link' && stage === 'preview' ? (
            <View className="flex-row items-center justify-between">
              <Chip variant="soft" color="accent" size="sm" className="self-center">
                <Chip.Label>
                  {platform.toUpperCase()} · {CATEGORY_LABEL[category]}
                </Chip.Label>
              </Chip>
              <ZText weight="bold" tabular className="text-xs text-primary">
                ~{formatMinorUnits(Math.round((Number(costMajorInput) || 0) * 100), 'TRY', 'tr-TR')} / kişi
              </ZText>
            </View>
          ) : null}

          {/* Mekan Adı */}
          <InputGroup>
            <InputGroup.Prefix isDecorative>
              <MapPin size={15} color="#10B981" />
            </InputGroup.Prefix>
            <InputGroup.Input
              value={title}
              onChangeText={setTitle}
              placeholder="Mekan adı (Örn: Akçakoca Ceneviz Kalesi)"
            />
          </InputGroup>

          {/* Şehir & İlçe */}
          <View className="flex-row gap-2">
            <View className="flex-1">
              <InputGroup>
                <InputGroup.Input
                  value={city}
                  onChangeText={setCity}
                  placeholder="Şehir (Örn: Düzce)"
                />
              </InputGroup>
            </View>
            <View className="flex-1">
              <InputGroup>
                <InputGroup.Input
                  value={neighborhood}
                  onChangeText={setNeighborhood}
                  placeholder="İlçe (Örn: Akçakoca)"
                />
              </InputGroup>
            </View>
          </View>

          {/* Kategori Seçimi */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
            <View className="flex-row gap-1.5 px-1">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      triggerLightHaptic();
                      setCategory(opt.key);
                    }}
                    className="rounded-full px-3 py-1.5"
                    style={{
                      backgroundColor: active
                        ? '#10B981'
                        : isLight
                          ? 'rgba(15, 23, 42, 0.05)'
                          : 'rgba(255, 255, 255, 0.06)',
                      borderWidth: 1,
                      borderColor: active
                        ? '#34D399'
                        : isLight
                          ? 'rgba(15, 23, 42, 0.10)'
                          : 'rgba(255, 255, 255, 0.10)',
                    }}
                  >
                    <ZText
                      weight={active ? 'bold' : 'semibold'}
                      style={{
                        fontSize: 11,
                        color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                      }}
                    >
                      {opt.label}
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Tahmini Maliyet & Not */}
          <View className="flex-row gap-2">
            <View style={{ width: 126 }}>
              <InputGroup>
                <InputGroup.Prefix isDecorative>
                  <ZText weight="bold" className="text-xs text-primary">
                    ₺
                  </ZText>
                </InputGroup.Prefix>
                <InputGroup.Input
                  value={costMajorInput}
                  onChangeText={setCostMajorInput}
                  keyboardType="decimal-pad"
                  placeholder="Kişi başı"
                />
              </InputGroup>
            </View>
            <View className="flex-1">
              <InputGroup>
                <InputGroup.Input
                  value={aiSummary}
                  onChangeText={setAiSummary}
                  placeholder="Kısa not (opsiyonel)"
                />
              </InputGroup>
            </View>
          </View>

          {/* Collection Selector */}
          <View className="gap-1.5">
            <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
              KOLEKSİYON
            </ZText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
              <View className="flex-row gap-1.5 px-1">
                {placeCollections.map((col) => {
                  const active = selectedCollectionId === col.id;
                  return (
                    <Pressable
                      key={`scol-${col.id}`}
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedCollectionId(col.id);
                      }}
                      className="rounded-full px-3 py-1.5 border flex-row items-center gap-1"
                      style={{
                        backgroundColor: active
                          ? '#10B981'
                          : isLight
                            ? 'rgba(15, 23, 42, 0.05)'
                            : 'rgba(255, 255, 255, 0.06)',
                        borderColor: active
                          ? '#34D399'
                          : isLight
                            ? 'rgba(15, 23, 42, 0.10)'
                            : 'rgba(255, 255, 255, 0.10)',
                      }}
                    >
                      <ZText
                        weight={active ? 'bold' : 'semibold'}
                        style={{
                          fontSize: 11,
                          color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                        }}
                      >
                        {col.emoji} {col.name}
                      </ZText>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Optional Trip Group Attachment */}
          {groups.length > 0 ? (
            <View className="gap-1.5">
              <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
                GRUP ROTASINA EKLE (OPSİYONEL)
              </ZText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
                <View className="flex-row gap-2 px-1">
                  <Chip
                    variant={selectedGroupId === '' ? 'primary' : 'soft'}
                    color={selectedGroupId === '' ? 'accent' : 'default'}
                    size="sm"
                    className="self-center"
                    onPress={() => setSelectedGroupId('')}
                  >
                    <Chip.Label>Sadece Harita</Chip.Label>
                  </Chip>
                  {groups.map((g) => {
                    const active = selectedGroupId === g.id;
                    return (
                      <Chip
                        key={g.id}
                        variant={active ? 'primary' : 'soft'}
                        color={active ? 'accent' : 'default'}
                        size="sm"
                        className="self-center"
                        onPress={() => setSelectedGroupId(g.id)}
                      >
                        <Chip.Label>{g.name}</Chip.Label>
                      </Chip>
                    );
                  })}
                </View>
              </ScrollView>

              {selectedGroupId ? (
                <View className="flex-row gap-2 pt-1">
                  {[1, 2, 3].map((d) => {
                    const active = dayNumber === d;
                    return (
                      <SpringPressable
                        key={d}
                        onPress={() => setDayNumber(d)}
                        className={`rounded-full px-3 py-1 border ${
                          active
                            ? 'bg-accent border-accent'
                            : 'bg-surface-secondary border-border'
                        }`}
                      >
                        <ZText
                          weight="bold"
                          style={active ? { color: '#03150E', fontSize: 11 } : { fontSize: 11 }}
                          className={active ? '' : 'text-muted'}
                        >
                          {d}. Gün
                        </ZText>
                      </SpringPressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
          ) : null}

          <Button
            variant="primary"
            size="lg"
            isDisabled={!canSaveManual}
            onPress={handleSave}
          >
            <MapPin size={16} color="#03150E" />
            <Button.Label>
              {selectedGroupId ? 'Pinle ve Rotaya Ekle' : 'Haritaya Pinle'}
            </Button.Label>
          </Button>
        </Animated.View>
      ) : null}
    </AnimatedSheet>
  );
}
