import * as ImagePicker from 'expo-image-picker';
import {
  Button,
  Chip,
  Label,
  ScrollShadow,
  Surface,
  Switch,
  TagGroup,
  TextArea,
  TextField,
} from 'heroui-native';
import { Camera, Check, ImagePlus, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { ColorSelector } from '@/components/motion/ColorSelector';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import {
  CURATED_MEMORY_PHOTOS,
  type MemoryMood,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/lib/haptics';
import { MOOD_META } from './MemoryLightboxModal';

export function AddMemorySheet() {
  const activeSheet = useDemoWorkspaceStore((s) => s.activeSheet);
  const closeSheet = useDemoWorkspaceStore((s) => s.closeSheet);
  const groups = useDemoWorkspaceStore((s) => s.groups);
  const places = useDemoWorkspaceStore((s) => s.places);
  const addMemory = useDemoWorkspaceStore((s) => s.addMemory);
  const showToast = useDemoWorkspaceStore((s) => s.showToast);

  const isOpen = activeSheet?.type === 'add-memory';

  const [photoUrl, setPhotoUrl] = useState<string>(CURATED_MEMORY_PHOTOS[0].url);
  const [mood, setMood] = useState<MemoryMood>('keyifli');
  const [caption, setCaption] = useState('');
  const [groupId, setGroupId] = useState<string | undefined>(undefined);
  const [placeId, setPlaceId] = useState<string | undefined>(undefined);
  const [frameColor, setFrameColor] = useState('#10B981');
  const [shareToChat, setShareToChat] = useState(true);

  useEffect(() => {
    if (activeSheet?.type === 'add-memory') {
      setGroupId(activeSheet.defaultGroupId ?? groups[0]?.id);
      setPlaceId(activeSheet.defaultPlaceId);
      setCaption('');
      setMood('keyifli');
      const linkedPlace = activeSheet.defaultPlaceId
        ? places.find((p) => p.id === activeSheet.defaultPlaceId)
        : undefined;
      setPhotoUrl(linkedPlace?.coverImageUrl ?? CURATED_MEMORY_PHOTOS[0].url);
      setShareToChat(Boolean(activeSheet.defaultGroupId ?? groups[0]?.id));
    }
  }, [activeSheet, groups, places]);

  if (!isOpen) return null;

  const handlePickGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.78,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setPhotoUrl(result.assets[0].uri);
        triggerSuccessHaptic();
      }
    } catch {
      triggerWarningHaptic();
      showToast('Galeri açılamadı, izinleri kontrol et', 'warning');
    }
  };

  const handleCaptureCamera = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.78,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setPhotoUrl(result.assets[0].uri);
        triggerSuccessHaptic();
      }
    } catch {
      triggerWarningHaptic();
      showToast('Kamera Web önizlemede devre dışı; galeriden veya seçkiden fotoğraf kullanabilirsin', 'info');
    }
  };

  const handleSubmit = () => {
    const cleanCaption = caption.trim();
    if (!cleanCaption) {
      triggerWarningHaptic();
      showToast('Anı için kısa bir not yazmalısın', 'warning');
      return;
    }

    const linkedPlace = placeId ? places.find((p) => p.id === placeId) : undefined;
    addMemory({
      photoUrl,
      caption: cleanCaption,
      mood,
      groupId,
      placeId,
      locationLabel: linkedPlace
        ? `${linkedPlace.neighborhood} · ${linkedPlace.city}`
        : undefined,
      accentColor: frameColor,
      shareToChat,
    });
    triggerSuccessHaptic();
    showToast('Anı albüme eklendi!', 'success');
  };

  return (
    <AnimatedSheet
      visible={isOpen}
      onClose={closeSheet}
      specularColor="rgba(16, 185, 129, 0.40)"
    >
      <View style={{ gap: 14 }}>
        {/* Header */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <View className="h-9 w-9 rounded-2xl bg-primary/15 items-center justify-center">
              <Sparkles size={17} color="#10B981" />
            </View>
            <View>
              <ZText weight="extrabold" className="text-base text-foreground">
                Yeni Anı Ekle
              </ZText>
              <ZText weight="medium" className="text-xs text-muted">
                Gruba ve mekana kalıcı fotoğraf anısı bırak
              </ZText>
            </View>
          </View>
          <SpringPressable
            onPress={closeSheet}
            accessibilityLabel="Kapat"
            className="h-8 w-8 rounded-full bg-surface-secondary items-center justify-center"
          >
            <X size={16} color="#94A3B8" />
          </SpringPressable>
        </View>

        {/* Preview Stage */}
        <View
          className="rounded-3xl overflow-hidden border border-border relative"
          style={{ height: 170 }}
        >
          <Image
            source={{ uri: photoUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          <View
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
            }}
          >
            <Chip variant="soft" color="accent" size="sm">
              <Chip.Label>
                {MOOD_META[mood].emoji} {MOOD_META[mood].label}
              </Chip.Label>
            </Chip>
          </View>
        </View>

        {/* Camera / Gallery Picker Buttons */}
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button variant="secondary" size="sm" onPress={() => void handlePickGallery()}>
              <ImagePlus size={14} color="#10B981" />
              <Button.Label>Galeriden Seç</Button.Label>
            </Button>
          </View>
          <View className="flex-1">
            <Button variant="ghost" size="sm" onPress={() => void handleCaptureCamera()}>
              <Camera size={14} color="#38BDF8" />
              <Button.Label>Kamera</Button.Label>
            </Button>
          </View>
        </View>

        {/* Quick Preset Photo Thumbnails */}
        <View className="gap-1.5">
          <ZText weight="semibold" className="text-[11px] text-muted uppercase">
            Hızlı Albüm Kareleri
          </ZText>
          <ScrollShadow orientation="horizontal" size={24}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {CURATED_MEMORY_PHOTOS.map((preset) => {
                  const selected = photoUrl === preset.url;
                  return (
                    <Pressable
                      key={preset.id}
                      onPress={() => {
                        triggerLightHaptic();
                        setPhotoUrl(preset.url);
                      }}
                      style={{
                        width: 68,
                        borderRadius: 14,
                        overflow: 'hidden',
                        borderWidth: selected ? 2 : 1,
                        borderColor: selected ? '#10B981' : 'rgba(148, 163, 184, 0.22)',
                      }}
                    >
                      <Image
                        source={{ uri: preset.url }}
                        style={{ width: '100%', height: 52 }}
                        resizeMode="cover"
                      />
                      <View className="bg-surface-secondary py-1 px-1">
                        <ZText weight="semibold" className="text-[9px] text-foreground text-center" numberOfLines={1}>
                          {preset.label}
                        </ZText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </ScrollShadow>
        </View>

        {/* Quick Accent Frame ColorSelector */}
        <ColorSelector
          value={frameColor}
          onValueChange={setFrameColor}
          label="Anı Çerçeve Rengi"
        />

        {/* HeroUI TagGroup Mood Selector */}
        <View className="gap-1.5">
          <ZText weight="semibold" className="text-[11px] text-muted uppercase">
            Anı Modu
          </ZText>
          <TagGroup
            selectionMode="single"
            selectedKeys={new Set([mood])}
            onSelectionChange={(keys) => {
              const picked = Array.from(keys)[0];
              if (picked && picked in MOOD_META) {
                triggerLightHaptic();
                setMood(picked as MemoryMood);
              }
            }}
            size="sm"
          >
            <TagGroup.List>
              {(Object.keys(MOOD_META) as MemoryMood[]).map((key) => (
                <TagGroup.Item key={key} id={key}>
                  <TagGroup.ItemLabel>
                    {MOOD_META[key].emoji} {MOOD_META[key].label}
                  </TagGroup.ItemLabel>
                </TagGroup.Item>
              ))}
            </TagGroup.List>
          </TagGroup>
        </View>

        {/* HeroUI TextField + TextArea Caption */}
        <TextField isRequired>
          <Label>Hikaye / Açıklama</Label>
          <TextArea
            value={caption}
            onChangeText={setCaption}
            placeholder="Örn: Gün batımı yürüyüşü, ekip fotoğrafı..."
            numberOfLines={2}
          />
        </TextField>

        {/* Group Target Selector */}
        {groups.length > 0 ? (
          <View className="gap-1.5">
            <ZText weight="semibold" className="text-[11px] text-muted uppercase">
              Hangi Gruba Bağlansın
            </ZText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {groups.map((grp) => {
                  const active = grp.id === groupId;
                  return (
                    <SpringPressable
                      key={grp.id}
                      onPress={() => {
                        triggerLightHaptic();
                        setGroupId(active ? undefined : grp.id);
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
                        {grp.name}
                      </ZText>
                    </SpringPressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Optional Place Link */}
        {places.length > 0 ? (
          <View className="gap-1.5">
            <ZText weight="semibold" className="text-[11px] text-muted uppercase">
              Mekan Etiketi (İsteğe Bağlı)
            </ZText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-1.5">
                {places.slice(0, 5).map((plc) => {
                  const active = plc.id === placeId;
                  return (
                    <SpringPressable
                      key={plc.id}
                      onPress={() => {
                        triggerLightHaptic();
                        setPlaceId(active ? undefined : plc.id);
                      }}
                      className={`rounded-full px-3 py-1.5 border ${
                        active
                          ? 'bg-primary/20 border-primary'
                          : 'bg-surface-secondary border-border'
                      }`}
                    >
                      <ZText
                        weight="semibold"
                        className={`text-[11px] ${active ? 'text-primary' : 'text-muted'}`}
                      >
                        {plc.title}
                      </ZText>
                    </SpringPressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Share to Group Chat Switch */}
        {groupId ? (
          <Surface
            variant="secondary"
            className="rounded-2xl px-3.5 py-2.5 flex-row items-center justify-between border border-border"
          >
            <ZText weight="semibold" className="text-xs text-foreground">
              Grup sohbetinde anı kartı olarak paylaş
            </ZText>
            <Switch
              isSelected={shareToChat}
              onSelectedChange={setShareToChat}
            />
          </Surface>
        ) : null}

        <Button variant="primary" onPress={handleSubmit}>
          <Check size={16} color="#03150E" />
          <Button.Label>Anıyı Yükle & Kaydet</Button.Label>
        </Button>
      </View>
    </AnimatedSheet>
  );
}
