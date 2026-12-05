import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Avatar, Button, Chip, Surface } from 'heroui-native';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  type MemoryMood,
  type SharedMemory,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';
import { ZText } from '@/components/ui/ZText';

export const MOOD_META: Record<
  MemoryMood,
  { label: string; emoji: string; accent: string }
> = {
  keyifli: { label: 'Keyifli', emoji: '✨', accent: '#10B981' },
  lezzet: { label: 'Lezzet', emoji: '🍽️', accent: '#FB7185' },
  manzara: { label: 'Manzara', emoji: '🌅', accent: '#38BDF8' },
  gece: { label: 'Gece', emoji: '🌙', accent: '#A855F7' },
  ekip: { label: 'Ekip', emoji: '🫶', accent: '#FBBF24' },
};

const QUICK_EMOJIS = ['❤️', '🔥', '🤩', '👏'] as const;

interface MemoryLightboxModalProps {
  memory: SharedMemory | null;
  memories?: SharedMemory[];
  onSelectMemory?: (memoryId: string) => void;
  onClose: () => void;
}

/**
 * Fullscreen Interactive Image Viewer Lightbox (beUI Image Viewer) with 1/N counter,
 * Prev/Next gallery navigation, 2x spring Zoom toggle, emoji reactions & chat share.
 */
export function MemoryLightboxModal({
  memory,
  memories,
  onSelectMemory,
  onClose,
}: MemoryLightboxModalProps) {
  const currentUserId = useDemoWorkspaceStore((s) => s.currentUserId);
  const currentUser = useDemoWorkspaceStore((s) => s.currentUser);
  const knownUsers = useDemoWorkspaceStore((s) => s.knownUsers);
  const toggleMemoryReaction = useDemoWorkspaceStore(
    (s) => s.toggleMemoryReaction,
  );
  const sendGroupMessage = useDemoWorkspaceStore((s) => s.sendGroupMessage);
  const showToast = useDemoWorkspaceStore((s) => s.showToast);

  const [zoomed, setZoomed] = useState(false);
  const zoomScale = useSharedValue(1);

  useEffect(() => {
    setZoomed(false);
    zoomScale.value = withSpring(1, { damping: 18, stiffness: 220 });
  }, [memory?.id, zoomScale]);

  const toggleZoom = () => {
    triggerLightHaptic();
    const next = !zoomed;
    setZoomed(next);
    zoomScale.value = withSpring(next ? 1.85 : 1, { damping: 18, stiffness: 210 });
  };

  const zoomAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: zoomScale.value }],
  }));

  if (!memory) return null;

  const list = memories && memories.length > 0 ? memories : [memory];
  const currentIdx = Math.max(
    0,
    list.findIndex((item) => item.id === memory.id),
  );
  const hasMultiple = list.length > 1 && Boolean(onSelectMemory);

  const goPrev = () => {
    if (!hasMultiple) return;
    triggerLightHaptic();
    const prevIdx = (currentIdx - 1 + list.length) % list.length;
    onSelectMemory?.(list[prevIdx]!.id);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    triggerLightHaptic();
    const nextIdx = (currentIdx + 1) % list.length;
    onSelectMemory?.(list[nextIdx]!.id);
  };

  const author =
    memory.authorUserId === currentUserId
      ? {
          userId: currentUserId,
          firstName: currentUser.firstName,
          lastName: currentUser.lastName,
          username: currentUser.username,
          avatarUrl: currentUser.avatarUrl,
        }
      : knownUsers.find((u) => u.userId === memory.authorUserId) ?? {
          userId: memory.authorUserId,
          firstName: 'Zelro',
          lastName: 'Üye',
          username: 'zelro',
          avatarUrl: undefined,
        };

  const initials = `${author.firstName[0] ?? ''}${author.lastName[0] ?? ''}`.toUpperCase();
  const moodInfo = MOOD_META[memory.mood];

  return (
    <Modal
      visible={Boolean(memory)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(3, 4, 7, 0.96)',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            flex: 1,
            maxWidth: 460,
            width: '100%',
            alignSelf: 'center',
            justifyContent: 'space-between',
            paddingTop: 46,
            paddingBottom: 24,
            paddingHorizontal: 16,
          }}
        >
          {/* Top Bar: Location Pill + Counter + Zoom + Close */}
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={() => {
                if (memory.placeId) {
                  triggerLightHaptic();
                  onClose();
                  router.push({
                    pathname: '/place/[id]',
                    params: { id: memory.placeId },
                  });
                }
              }}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5 flex-1"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.10)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
              }}
            >
              <MapPin size={13} color="#34D399" />
              <ZText weight="bold" style={{ color: '#FFFFFF', fontSize: 12 }} numberOfLines={1}>
                {memory.locationLabel}
              </ZText>
            </Pressable>

            <View className="flex-row items-center gap-1.5">
              {list.length > 1 ? (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  }}
                >
                  <ZText weight="bold" tabular style={{ color: '#FFFFFF', fontSize: 11 }}>
                    {currentIdx + 1} / {list.length}
                  </ZText>
                </View>
              ) : null}

              <Pressable
                onPress={toggleZoom}
                accessibilityLabel={zoomed ? 'Uzaklaştır' : 'Yakınlaştır'}
                className="h-9 w-9 rounded-full items-center justify-center"
                style={{
                  backgroundColor: zoomed ? 'rgba(16, 185, 129, 0.28)' : 'rgba(255, 255, 255, 0.12)',
                  borderWidth: 1,
                  borderColor: zoomed ? '#10B981' : 'rgba(255, 255, 255, 0.18)',
                }}
              >
                {zoomed ? (
                  <ZoomOut size={16} color="#6EE7B7" />
                ) : (
                  <ZoomIn size={16} color="#FFFFFF" />
                )}
              </Pressable>

              <Pressable
                onPress={onClose}
                accessibilityLabel="Anıyı Kapat"
                className="h-9 w-9 rounded-full items-center justify-center"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.18)',
                }}
              >
                <X size={17} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* Center Photo Frame with Animated Zoom & Gallery Prev/Next */}
          <View
            className="rounded-3xl overflow-hidden my-3 relative"
            style={{
              height: 400,
              backgroundColor: '#0C1018',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.14)',
            }}
          >
            <Animated.View
              key={memory.id}
              entering={FadeIn.duration(220)}
              style={[{ width: '100%', height: '100%' }, zoomAnimStyle]}
            >
              <Image
                source={{ uri: memory.photoUrl }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            </Animated.View>

            {hasMultiple ? (
              <>
                <Pressable
                  onPress={goPrev}
                  accessibilityLabel="Önceki Fotoğraf"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '44%',
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    backgroundColor: 'rgba(6, 8, 12, 0.72)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.18)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronLeft size={18} color="#FFFFFF" />
                </Pressable>
                <Pressable
                  onPress={goNext}
                  accessibilityLabel="Sonraki Fotoğraf"
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '44%',
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    backgroundColor: 'rgba(6, 8, 12, 0.72)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.18)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronRight size={18} color="#FFFFFF" />
                </Pressable>
              </>
            ) : null}

            <LinearGradient
              colors={['transparent', 'rgba(4, 6, 10, 0.90)']}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                paddingHorizontal: 16,
                paddingTop: 42,
                paddingBottom: 16,
                gap: 8,
              }}
            >
              <View className="flex-row items-center justify-between">
                <Chip variant="soft" color="accent" size="sm">
                  <Chip.Label>
                    {moodInfo.emoji} {moodInfo.label}
                  </Chip.Label>
                </Chip>
                <ZText weight="medium" style={{ color: '#CBD5E1', fontSize: 11 }}>
                  {memory.takenAtLabel}
                </ZText>
              </View>

              <ZText weight="bold" style={{ color: '#FFFFFF', fontSize: 15 }}>
                {memory.caption}
              </ZText>
            </LinearGradient>
          </View>

          {/* Bottom Controls */}
          <Surface
            variant="secondary"
            className="rounded-3xl p-4 gap-3 border border-white/10"
          >
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-row items-center gap-2.5 flex-1">
                <Avatar
                  size="sm"
                  alt={`${author.firstName} ${author.lastName}`}
                  variant="soft"
                  color="accent"
                >
                  {author.avatarUrl ? (
                    <Avatar.Image source={{ uri: author.avatarUrl }} />
                  ) : null}
                  <Avatar.Fallback>{initials}</Avatar.Fallback>
                </Avatar>
                <View className="flex-1">
                  <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                    {author.firstName} {author.lastName}
                  </ZText>
                  <ZText weight="medium" className="text-xs text-muted" numberOfLines={1}>
                    @{author.username}
                  </ZText>
                </View>
              </View>

              <View className="flex-row items-center gap-1.5">
                {QUICK_EMOJIS.map((emoji) => {
                  const found = memory.reactions.find((r) => r.emoji === emoji);
                  const active = Boolean(found?.reactedByMe);
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => {
                        triggerLightHaptic();
                        toggleMemoryReaction(memory.id, emoji);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 8,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: active
                          ? 'rgba(16, 185, 129, 0.22)'
                          : 'rgba(148, 163, 184, 0.14)',
                        borderWidth: 1,
                        borderColor: active
                          ? '#10B981'
                          : 'rgba(148, 163, 184, 0.20)',
                      }}
                    >
                      <ZText style={{ fontSize: 13 }}>{emoji}</ZText>
                      {found && found.count > 0 ? (
                        <ZText
                          weight="bold"
                          tabular
                          style={{
                            fontSize: 11,
                            color: active ? '#34D399' : '#CBD5E1',
                          }}
                        >
                          {found.count}
                        </ZText>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="flex-row gap-2">
              {memory.placeId ? (
                <View className="flex-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      triggerLightHaptic();
                      onClose();
                      router.push({
                        pathname: '/place/[id]',
                        params: { id: memory.placeId! },
                      });
                    }}
                  >
                    <MapPin size={14} color="#10B981" />
                    <Button.Label>Mekana Git</Button.Label>
                  </Button>
                </View>
              ) : null}

              {memory.groupId ? (
                <View className="flex-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      sendGroupMessage({
                        groupId: memory.groupId!,
                        kind: 'memory',
                        memoryId: memory.id,
                        text: memory.caption,
                      });
                      triggerSuccessHaptic();
                      showToast('Anı kartı grup sohbetine gönderildi', 'success');
                      onClose();
                    }}
                  >
                    <MessageCircle size={14} color="#03150E" />
                    <Button.Label>Sohbette Paylaş</Button.Label>
                  </Button>
                </View>
              ) : null}
            </View>
          </Surface>
        </View>
      </View>
    </Modal>
  );
}
