import { LinearGradient } from 'expo-linear-gradient';
import {
  Avatar,
  Button,
  Card,
  Chip,
  PressableFeedback,
  ScrollShadow,
  TagGroup,
} from 'heroui-native';
import { Camera, Heart, MapPin, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { AnimatedAvatarGroup } from '@/components/motion/AnimatedAvatarGroup';
import { MotionCard, SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';
import {
  type MemoryMood,
  type PreviewMember,
  type SharedMemory,
  useDemoWorkspaceStore,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';
import { MemoryLightboxModal, MOOD_META } from './MemoryLightboxModal';

interface GroupMemoriesWallProps {
  groupId?: string;
  placeId?: string;
  defaultGroupId?: string;
}

const HEIGHT_BY_ASPECT: Record<SharedMemory['aspect'], number> = {
  tall: 214,
  square: 168,
  wide: 186,
};

export function GroupMemoriesWall({
  groupId,
  placeId,
  defaultGroupId,
}: GroupMemoriesWallProps) {
  const memories = useDemoWorkspaceStore((s) => s.memories);
  const currentUserId = useDemoWorkspaceStore((s) => s.currentUserId);
  const currentUser = useDemoWorkspaceStore((s) => s.currentUser);
  const knownUsers = useDemoWorkspaceStore((s) => s.knownUsers);
  const openSheet = useDemoWorkspaceStore((s) => s.openSheet);

  const [moodFilter, setMoodFilter] = useState<'all' | MemoryMood>('all');
  const [lightboxMemoryId, setLightboxMemoryId] = useState<string | null>(null);

  const scopedMemories = useMemo(() => {
    return memories.filter((m) => {
      if (groupId && m.groupId !== groupId) return false;
      if (placeId && m.placeId !== placeId) return false;
      return true;
    });
  }, [memories, groupId, placeId]);

  const filteredMemories = useMemo(() => {
    if (moodFilter === 'all') return scopedMemories;
    return scopedMemories.filter((m) => m.mood === moodFilter);
  }, [scopedMemories, moodFilter]);

  const contributors = useMemo(() => {
    const map = new Map<string, PreviewMember>();
    for (const mem of scopedMemories) {
      if (map.has(mem.authorUserId)) continue;
      if (mem.authorUserId === currentUserId) {
        map.set(currentUserId, {
          userId: currentUserId,
          publicId: currentUser.publicId,
          firstName: currentUser.firstName,
          lastName: currentUser.lastName,
          username: currentUser.username,
          role: 'owner',
          avatarColors: ['#10B981', '#0D9488'],
          avatarUrl: currentUser.avatarUrl,
        });
      } else {
        const found = knownUsers.find((u) => u.userId === mem.authorUserId);
        if (found) map.set(found.userId, found);
      }
    }
    return Array.from(map.values());
  }, [scopedMemories, currentUserId, currentUser, knownUsers]);

  const activeLightboxMemory = useMemo(
    () =>
      lightboxMemoryId
        ? memories.find((m) => m.id === lightboxMemoryId) ?? null
        : null,
    [memories, lightboxMemoryId],
  );

  const leftCol = filteredMemories.filter((_, idx) => idx % 2 === 0);
  const rightCol = filteredMemories.filter((_, idx) => idx % 2 === 1);

  const resolveAuthor = (authorId: string) => {
    if (authorId === currentUserId) {
      return {
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        avatarUrl: currentUser.avatarUrl,
      };
    }
    const found = knownUsers.find((u) => u.userId === authorId);
    return {
      firstName: found?.firstName ?? 'Zelro',
      lastName: found?.lastName ?? 'Üye',
      avatarUrl: found?.avatarUrl,
    };
  };

  const renderMemoryCard = (mem: SharedMemory, idx: number) => {
    const author = resolveAuthor(mem.authorUserId);
    const moodInfo = MOOD_META[mem.mood];
    const totalReactions = mem.reactions.reduce((acc, r) => acc + r.count, 0);
    const initials = `${author.firstName[0] ?? ''}${author.lastName[0] ?? ''}`.toUpperCase();

    return (
      <MotionCard key={mem.id} index={idx}>
        <PressableFeedback
          onPress={() => {
            triggerLightHaptic();
            setLightboxMemoryId(mem.id);
          }}
          className="rounded-3xl overflow-hidden border border-border bg-surface relative"
          style={{ height: HEIGHT_BY_ASPECT[mem.aspect] }}
        >
          <PressableFeedback.Highlight />
          <Image
            source={{ uri: mem.photoUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />

          {/* Top Pills */}
          <View
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              right: 8,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: 'rgba(8, 10, 15, 0.78)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.14)',
              }}
            >
              <ZText weight="bold" style={{ color: '#FFFFFF', fontSize: 10 }}>
                {moodInfo.emoji} {moodInfo.label}
              </ZText>
            </View>

            {totalReactions > 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: 'rgba(8, 10, 15, 0.78)',
                }}
              >
                <Heart size={10} color="#FB7185" fill="#FB7185" />
                <ZText weight="bold" tabular style={{ color: '#FFFFFF', fontSize: 10 }}>
                  {totalReactions}
                </ZText>
              </View>
            ) : null}
          </View>

          {/* Bottom Gradient Scrim */}
          <LinearGradient
            colors={['transparent', 'rgba(5, 7, 11, 0.88)', 'rgba(5, 7, 11, 0.96)']}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 10,
              paddingTop: 28,
              paddingBottom: 10,
              gap: 4,
            }}
          >
            <ZText
              weight="bold"
              style={{ color: '#FFFFFF', fontSize: 11, lineHeight: 15 }}
              numberOfLines={2}
            >
              {mem.caption}
            </ZText>
            <View className="flex-row items-center gap-1.5">
              <Avatar size="sm" alt={author.firstName} variant="soft" color="accent">
                {author.avatarUrl ? (
                  <Avatar.Image source={{ uri: author.avatarUrl }} />
                ) : null}
                <Avatar.Fallback>{initials}</Avatar.Fallback>
              </Avatar>
              <ZText
                weight="semibold"
                style={{ color: '#CBD5E1', fontSize: 10 }}
                numberOfLines={1}
                className="flex-1"
              >
                {mem.locationLabel}
              </ZText>
            </View>
          </LinearGradient>
        </PressableFeedback>
      </MotionCard>
    );
  };

  return (
    <View className="gap-3.5">
      {/* Header Summary Bento */}
      <Card className="bg-surface border border-border rounded-3xl overflow-hidden relative">
        <SpecularHighlight tintColor="rgba(16, 185, 129, 0.40)" />
        <Card.Body className="p-4 gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className="h-10 w-10 rounded-2xl bg-primary/15 items-center justify-center">
                <Camera size={18} color="#10B981" />
              </View>
              <View className="flex-1">
                <Card.Title className="text-sm">
                  {placeId ? 'Mekan Anı Duvarı' : 'Ortak Anı Albümü'}
                </Card.Title>
                <Card.Description className="text-xs">
                  {scopedMemories.length} fotoğraf anısı · {contributors.length} katılımcı
                </Card.Description>
              </View>
            </View>

            <Button
              variant="primary"
              size="sm"
              onPress={() => {
                triggerLightHaptic();
                openSheet({
                  type: 'add-memory',
                  defaultGroupId: groupId ?? defaultGroupId,
                  defaultPlaceId: placeId,
                });
              }}
            >
              <Plus size={14} color="#03150E" />
              <Button.Label>Anı Ekle</Button.Label>
            </Button>
          </View>

          {contributors.length > 0 ? (
            <View className="flex-row items-center justify-between pt-2 border-t border-border">
              <AnimatedAvatarGroup members={contributors} max={5} size="xs" />
              <Chip variant="soft" color="accent" size="sm">
                <Chip.Label>Tam Ekran Önizleme</Chip.Label>
              </Chip>
            </View>
          ) : null}
        </Card.Body>
      </Card>

      {/* Photo Stories Strip wrapped in HeroUI ScrollShadow */}
      {scopedMemories.length > 0 ? (
        <ScrollShadow orientation="horizontal" size={26}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2.5 py-0.5">
              {scopedMemories.slice(0, 8).map((mem) => (
                <Pressable
                  key={`story-${mem.id}`}
                  onPress={() => {
                    triggerLightHaptic();
                    setLightboxMemoryId(mem.id);
                  }}
                  style={{ width: 68, alignItems: 'center', gap: 4 }}
                >
                  <View
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 20,
                      padding: 2,
                      borderWidth: 2,
                      borderColor: MOOD_META[mem.mood].accent,
                    }}
                  >
                    <Image
                      source={{ uri: mem.photoUrl }}
                      style={{ width: '100%', height: '100%', borderRadius: 16 }}
                      resizeMode="cover"
                    />
                  </View>
                  <ZText
                    weight="semibold"
                    className="text-[10px] text-muted text-center"
                    numberOfLines={1}
                  >
                    {mem.placeTitle ?? mem.locationLabel}
                  </ZText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </ScrollShadow>
      ) : null}

      {/* HeroUI TagGroup Mood Filter */}
      <TagGroup
        selectionMode="single"
        selectedKeys={new Set([moodFilter])}
        onSelectionChange={(keys) => {
          const picked = Array.from(keys)[0];
          if (picked) {
            triggerLightHaptic();
            setMoodFilter(picked as 'all' | MemoryMood);
          }
        }}
        size="sm"
      >
        <TagGroup.List>
          <TagGroup.Item id="all">
            <TagGroup.ItemLabel>Tümü ({scopedMemories.length})</TagGroup.ItemLabel>
          </TagGroup.Item>
          {(Object.keys(MOOD_META) as MemoryMood[]).map((key) => (
            <TagGroup.Item key={key} id={key}>
              <TagGroup.ItemLabel>
                {MOOD_META[key].emoji} {MOOD_META[key].label}
              </TagGroup.ItemLabel>
            </TagGroup.Item>
          ))}
        </TagGroup.List>
      </TagGroup>

      {/* 2-Column Editorial Masonry Grid */}
      {filteredMemories.length === 0 ? (
        <Card className="bg-surface border border-border rounded-3xl p-6 items-center gap-2">
          <MapPin size={22} color="#10B981" />
          <ZText weight="bold" className="text-sm text-foreground">
            Bu filtrede anı henüz yok
          </ZText>
          <Button
            variant="secondary"
            size="sm"
            onPress={() =>
              openSheet({
                type: 'add-memory',
                defaultGroupId: groupId ?? defaultGroupId,
                defaultPlaceId: placeId,
              })
            }
          >
            <Button.Label>İlk Anıyı Ekle</Button.Label>
          </Button>
        </Card>
      ) : (
        <View className="flex-row gap-2.5 items-start">
          <View className="flex-1 gap-2.5">
            {leftCol.map((mem, idx) => renderMemoryCard(mem, idx))}
          </View>
          <View className="flex-1 gap-2.5">
            {rightCol.map((mem, idx) => renderMemoryCard(mem, idx + 1))}
          </View>
        </View>
      )}

      <MemoryLightboxModal
        memory={activeLightboxMemory}
        memories={filteredMemories}
        onSelectMemory={(nextId) => setLightboxMemoryId(nextId)}
        onClose={() => setLightboxMemoryId(null)}
      />
    </View>
  );
}
