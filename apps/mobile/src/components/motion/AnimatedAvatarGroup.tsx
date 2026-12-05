import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useUniwind } from 'uniwind';
import { ZText } from '@/components/ui/ZText';
import type { PreviewMember } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

type AvatarSizeKey = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_PX: Record<AvatarSizeKey, number> = {
  xs: 26,
  sm: 32,
  md: 38,
  lg: 74,
};

const FONT_SIZE_PX: Record<AvatarSizeKey, number> = {
  xs: 10,
  sm: 11,
  md: 13,
  lg: 24,
};

const ROLE_LABEL: Record<PreviewMember['role'], string> = {
  owner: 'Sahip',
  admin: 'Yönetici',
  member: 'Üye',
};

const ROLE_TEXT_COLOR: Record<PreviewMember['role'], string> = {
  owner: '#FBBF24',
  admin: '#34D399',
  member: '#94A3B8',
};

interface MemberAvatarCircleProps {
  member: Pick<
    PreviewMember,
    'firstName' | 'lastName' | 'avatarColors' | 'avatarUrl' | 'role'
  >;
  size?: AvatarSizeKey | number;
  ringColor?: string;
  showOwnerBadge?: boolean;
  isHighlighted?: boolean;
}

export function MemberAvatarCircle({
  member,
  size = 'sm',
  ringColor,
  showOwnerBadge = false,
  isHighlighted = false,
}: MemberAvatarCircleProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [member.avatarUrl]);

  const resolvedPx = typeof size === 'number' ? size : SIZE_PX[size];
  const resolvedFontSize =
    typeof size === 'number' ? Math.max(10, Math.round(size * 0.34)) : FONT_SIZE_PX[size];

  const borderStrokeColor = ringColor ?? (isLight ? '#FFFFFF' : '#0C0E14');
  const initials = `${member.firstName[0] ?? ''}${member.lastName[0] ?? ''}`.toUpperCase();
  const showImage = Boolean(member.avatarUrl && !imgFailed);

  return (
    <View style={{ width: resolvedPx, height: resolvedPx, position: 'relative' }}>
      <View
        style={{
          width: resolvedPx,
          height: resolvedPx,
          borderRadius: resolvedPx / 2,
          borderWidth: 2,
          borderColor: isHighlighted ? '#34D399' : borderStrokeColor,
          overflow: 'hidden',
        }}
      >
        {showImage ? (
          <Image
            source={{ uri: member.avatarUrl }}
            onError={() => setImgFailed(true)}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[member.avatarColors[0], member.avatarColors[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ZText
              weight="extrabold"
              style={{
                color: '#FFFFFF',
                fontSize: resolvedFontSize,
                letterSpacing: -0.2,
              }}
            >
              {initials}
            </ZText>
          </LinearGradient>
        )}
      </View>

      {showOwnerBadge && member.role === 'owner' ? (
        <View
          style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: Math.max(12, Math.round(resolvedPx * 0.36)),
            height: Math.max(12, Math.round(resolvedPx * 0.36)),
            borderRadius: 999,
            backgroundColor: '#F59E0B',
            borderWidth: 1.5,
            borderColor: borderStrokeColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Crown size={Math.max(7, Math.round(resolvedPx * 0.2))} color="#1C1202" />
        </View>
      ) : null}
    </View>
  );
}

interface AnimatedAvatarSlotProps {
  member: PreviewMember;
  index: number;
  activeIndex: number | null;
  size: 'xs' | 'sm' | 'md';
  overlapPx: number;
  interactive: boolean;
  ringColor: string;
  onToggleActive: (idx: number) => void;
  onHoverStart: (idx: number) => void;
  onHoverEnd: () => void;
}

const SPRING_CONFIG = { damping: 16, stiffness: 260, mass: 0.7 };

function AnimatedAvatarSlot({
  member,
  index,
  activeIndex,
  size,
  overlapPx,
  interactive,
  ringColor,
  onToggleActive,
  onHoverStart,
  onHoverEnd,
}: AnimatedAvatarSlotProps) {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const isActive = interactive && activeIndex === index;

  useEffect(() => {
    if (!interactive || activeIndex === null) {
      translateY.value = withSpring(0, SPRING_CONFIG);
      translateX.value = withSpring(0, SPRING_CONFIG);
      scale.value = withSpring(1, SPRING_CONFIG);
      return;
    }

    if (index === activeIndex) {
      translateY.value = withSpring(-6, SPRING_CONFIG);
      translateX.value = withSpring(0, SPRING_CONFIG);
      scale.value = withSpring(1.16, SPRING_CONFIG);
    } else if (index < activeIndex) {
      translateY.value = withSpring(0, SPRING_CONFIG);
      translateX.value = withSpring(-6, SPRING_CONFIG);
      scale.value = withSpring(0.96, SPRING_CONFIG);
    } else {
      translateY.value = withSpring(0, SPRING_CONFIG);
      translateX.value = withSpring(6, SPRING_CONFIG);
      scale.value = withSpring(0.96, SPRING_CONFIG);
    }
  }, [activeIndex, index, interactive, scale, translateX, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handlePress = (e: GestureResponderEvent) => {
    e.stopPropagation?.();
    if (!interactive) return;
    triggerLightHaptic();
    onToggleActive(index);
  };

  if (!interactive) {
    return (
      <View
        style={{
          marginLeft: index > 0 ? -overlapPx : 0,
          zIndex: 20 - index,
        }}
      >
        <MemberAvatarCircle
          member={member}
          size={size}
          ringColor={ringColor}
          showOwnerBadge={index === 0}
        />
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        animStyle,
        {
          marginLeft: index > 0 ? -overlapPx : 0,
          zIndex: isActive ? 50 : 20 - index,
        },
      ]}
    >
      <Pressable
        onPress={handlePress}
        onHoverIn={() => onHoverStart(index)}
        onHoverOut={onHoverEnd}
        hitSlop={4}
      >
        <MemberAvatarCircle
          member={member}
          size={size}
          ringColor={ringColor}
          showOwnerBadge={index === 0}
          isHighlighted={isActive}
        />
      </Pressable>
    </Animated.View>
  );
}

export interface AnimatedAvatarGroupProps {
  members: ReadonlyArray<PreviewMember>;
  max?: number;
  size?: 'xs' | 'sm' | 'md';
  interactive?: boolean;
  ringColor?: string;
  onSelectMember?: (member: PreviewMember) => void;
}

export function AnimatedAvatarGroup({
  members,
  max = 3,
  size = 'sm',
  interactive = true,
  ringColor,
  onSelectMember,
}: AnimatedAvatarGroupProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const [expanded, setExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const avatarPx = SIZE_PX[size];
  const overlapPx = size === 'xs' ? 8 : size === 'sm' ? 10 : 12;
  const resolvedRing = ringColor ?? (isLight ? '#FFFFFF' : '#0C0E14');

  const hasOverflow = members.length > max;
  const visibleMembers = expanded ? members : members.slice(0, max);
  const hiddenCount = Math.max(0, members.length - max);
  const activeMember =
    activeIndex !== null ? visibleMembers[activeIndex] ?? null : null;

  return (
    <View style={{ position: 'relative', overflow: 'visible', zIndex: activeMember ? 60 : 1 }}>
      {interactive && activeMember ? (
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(100)}
          pointerEvents={onSelectMember ? 'auto' : 'none'}
          style={{
            position: 'absolute',
            bottom: avatarPx + 10,
            left: 0,
            zIndex: 80,
          }}
        >
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              onSelectMember?.(activeMember);
            }}
            className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1 border"
            style={{
              backgroundColor: isLight
                ? 'rgba(15, 23, 42, 0.94)'
                : 'rgba(17, 21, 32, 0.96)',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              shadowColor: '#000',
              shadowOpacity: 0.35,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            <ZText weight="bold" className="text-[11px] text-white" numberOfLines={1}>
              {activeMember.firstName} {activeMember.lastName}
            </ZText>
            <ZText
              weight="semibold"
              style={{
                fontSize: 10,
                color: ROLE_TEXT_COLOR[activeMember.role],
              }}
            >
              · {ROLE_LABEL[activeMember.role]}
            </ZText>
            {onSelectMember ? <ChevronRight size={11} color="#94A3B8" /> : null}
          </Pressable>
        </Animated.View>
      ) : null}

      <View className="flex-row items-center" style={{ overflow: 'visible' }}>
        {visibleMembers.map((member, idx) => (
          <AnimatedAvatarSlot
            key={member.userId}
            member={member}
            index={idx}
            activeIndex={activeIndex}
            size={size}
            overlapPx={overlapPx}
            interactive={interactive}
            ringColor={resolvedRing}
            onToggleActive={(clickedIdx) => {
              if (activeIndex === clickedIdx && onSelectMember) {
                onSelectMember(member);
                return;
              }
              setActiveIndex((prev) => (prev === clickedIdx ? null : clickedIdx));
            }}
            onHoverStart={(hoveredIdx) => setActiveIndex(hoveredIdx)}
            onHoverEnd={() => setActiveIndex(null)}
          />
        ))}

        {hasOverflow && !expanded ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              if (!interactive) return;
              triggerLightHaptic();
              setExpanded(true);
            }}
            style={{
              marginLeft: -overlapPx,
              width: avatarPx,
              height: avatarPx,
              borderRadius: avatarPx / 2,
              borderWidth: 2,
              borderColor: resolvedRing,
              zIndex: 5,
            }}
            className="bg-surface-tertiary items-center justify-center"
          >
            <ZText
              weight="extrabold"
              tabular
              style={{
                fontSize: size === 'xs' ? 9 : 10,
              }}
              className="text-foreground"
            >
              +{hiddenCount}
            </ZText>
          </Pressable>
        ) : null}

        {hasOverflow && expanded && interactive ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              triggerLightHaptic();
              setExpanded(false);
              setActiveIndex(null);
            }}
            style={{
              marginLeft: 6,
              width: avatarPx - 4,
              height: avatarPx - 4,
              borderRadius: (avatarPx - 4) / 2,
            }}
            className="bg-surface-tertiary border border-border items-center justify-center"
          >
            <ChevronLeft size={13} color="#94A3B8" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
