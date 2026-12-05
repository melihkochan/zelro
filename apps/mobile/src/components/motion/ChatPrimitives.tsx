import { Avatar, Button } from 'heroui-native';
import { ArrowDown } from 'lucide-react-native';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { ZText } from '@/components/ui/ZText';

type MessageSenderSide = 'user' | 'assistant';

const MessageSideContext = createContext<MessageSenderSide>('assistant');

export function MessageGroup({
  spacing = 'compact',
  children,
}: {
  spacing?: 'compact' | 'default';
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: spacing === 'default' ? 14 : 6 }}>{children}</View>
  );
}

export function Message({
  from,
  animateIn = false,
  children,
}: {
  from: MessageSenderSide;
  animateIn?: boolean;
  children: React.ReactNode;
}) {
  const isUser = from === 'user';
  return (
    <MessageSideContext.Provider value={from}>
      <Animated.View
        entering={animateIn ? FadeInDown.springify().damping(18).stiffness(210) : undefined}
        style={{
          flexDirection: 'row',
          justifyContent: isUser ? 'flex-end' : 'flex-start',
          alignItems: 'flex-end',
          gap: 8,
        }}
      >
        {children}
      </Animated.View>
    </MessageSideContext.Provider>
  );
}

export function MessageAvatar({
  placeholder = false,
  name = 'Zelro',
  avatarUrl,
  children,
}: {
  placeholder?: boolean;
  name?: string;
  avatarUrl?: string;
  children?: React.ReactNode;
}) {
  if (placeholder) {
    return <View style={{ width: 32, height: 32 }} />;
  }

  const initials = name
    .split(' ')
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Avatar size="sm" alt={name} variant="soft" color="accent">
      {avatarUrl ? <Avatar.Image source={{ uri: avatarUrl }} /> : null}
      <Avatar.Fallback>{children ?? initials}</Avatar.Fallback>
    </Avatar>
  );
}

export function MessageContent({ children }: { children: React.ReactNode }) {
  const side = useContext(MessageSideContext);
  return (
    <View
      style={{
        maxWidth: '86%',
        alignItems: side === 'user' ? 'flex-end' : 'flex-start',
        gap: 3,
      }}
    >
      {children}
    </View>
  );
}

export function MessageHeader({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-row items-center gap-1.5 px-1">{children}</View>
  );
}

export function MessageFooter({ children }: { children: React.ReactNode }) {
  return <View className="px-1">{children}</View>;
}

export function MessageMarker({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-2.5 my-1">
      <View className="flex-1 h-px bg-border" />
      <View className="rounded-full bg-surface-secondary border border-border px-2.5 py-0.5">
        <ZText weight="semibold" className="text-[10px] text-muted">
          {label}
        </ZText>
      </View>
      <View className="flex-1 h-px bg-border" />
    </View>
  );
}

function TypingDot({ delayMs }: { delayMs: number }) {
  const y = useSharedValue(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      y.value = withRepeat(
        withTiming(-4, { duration: 360, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, y]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: '#10B981',
        },
        animStyle,
      ]}
    />
  );
}

export function MessageTyping({ label = 'Yazıyor...' }: { label?: string }) {
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      accessibilityLabel={label}
      className="flex-row items-center gap-1.5 rounded-2xl bg-surface-secondary border border-border px-3.5 py-2.5 self-start"
    >
      <TypingDot delayMs={0} />
      <TypingDot delayMs={120} />
      <TypingDot delayMs={240} />
    </Animated.View>
  );
}

export type BubbleVariant =
  | 'solid'
  | 'soft'
  | 'tint'
  | 'outline'
  | 'ghost'
  | 'danger';

export function MessageBubble({
  variant = 'soft',
  align,
  animateIn = false,
  children,
}: {
  variant?: BubbleVariant;
  align?: 'start' | 'end';
  animateIn?: boolean;
  children: React.ReactNode;
}) {
  const side = useContext(MessageSideContext);
  const resolvedAlign = align ?? (side === 'user' ? 'end' : 'start');

  const styleByVariant: Record<
    BubbleVariant,
    { bg: string; border: string }
  > = {
    solid: { bg: 'rgba(16, 185, 129, 0.16)', border: 'rgba(52, 211, 153, 0.42)' },
    soft: { bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.22)' },
    tint: { bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.30)' },
    outline: { bg: 'transparent', border: 'rgba(148, 163, 184, 0.32)' },
    ghost: { bg: 'transparent', border: 'transparent' },
    danger: { bg: 'rgba(244, 63, 94, 0.12)', border: 'rgba(244, 63, 94, 0.35)' },
  };
  const palette = styleByVariant[variant];

  return (
    <Animated.View
      entering={animateIn ? FadeInDown.springify().damping(18).stiffness(210) : undefined}
      style={{
        alignSelf: resolvedAlign === 'end' ? 'flex-end' : 'flex-start',
        borderRadius: 20,
        borderBottomRightRadius: resolvedAlign === 'end' ? 6 : 20,
        borderBottomLeftRadius: resolvedAlign === 'start' ? 6 : 20,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}
    >
      {children}
    </Animated.View>
  );
}

export function MessageBubbleContent({
  children,
}: {
  children: React.ReactNode;
}) {
  if (typeof children === 'string') {
    return (
      <ZText weight="medium" className="text-xs text-foreground leading-4">
        {children}
      </ZText>
    );
  }
  return <View>{children}</View>;
}

export function MessageBubbleCollapsible({
  text,
  collapsedLines = 3,
  moreLabel = 'Daha fazla göster',
  lessLabel = 'Daha az göster',
}: {
  text: string;
  collapsedLines?: number;
  moreLabel?: string;
  lessLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const needsToggle = text.length > 130;

  return (
    <View className="gap-1">
      <ZText
        weight="medium"
        className="text-xs text-foreground leading-4"
        numberOfLines={!open && needsToggle ? collapsedLines : undefined}
      >
        {text}
      </ZText>
      {needsToggle ? (
        <Pressable onPress={() => setOpen((o) => !o)}>
          <ZText weight="bold" className="text-[11px] text-primary">
            {open ? lessLabel : moreLabel}
          </ZText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function MessageScroller({
  maxHeight = 400,
  itemCount = 0,
  children,
}: {
  maxHeight?: number;
  itemCount?: number;
  children: React.ReactNode;
}) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [showJump, setShowJump] = useState(false);

  useEffect(() => {
    if (itemCount > 0) {
      const id = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 90);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [itemCount]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const distanceFromBottom =
      contentSize.height - layoutMeasurement.height - contentOffset.y;
    setShowJump(distanceFromBottom > 120);
  };

  return (
    <View style={{ position: 'relative' }}>
      <ScrollView
        ref={scrollRef}
        style={
          [
            { maxHeight, minHeight: Math.min(260, maxHeight) },
            { overscrollBehavior: 'contain' } as object,
          ]
        }
        contentContainerStyle={{ paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={80}
        nestedScrollEnabled
      >
        {children}
      </ScrollView>

      {showJump ? (
        <View
          style={{
            position: 'absolute',
            bottom: 8,
            alignSelf: 'center',
          }}
        >
          <Button
            variant="secondary"
            size="sm"
            onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
          >
            <ArrowDown size={13} color="#10B981" />
            <Button.Label>Son Mesajlar</Button.Label>
          </Button>
        </View>
      ) : null}
    </View>
  );
}
