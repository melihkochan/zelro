import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { ZText } from '@/components/ui/ZText';
import { BeuiLoader } from './BeuiLoader';

const DEFAULT_PHRASES = [
  'Düşünülüyor',
  'Bağlam okunuyor',
  'Veriler işleniyor',
  'Sonuç hazırlanıyor',
];

export type ReasoningTextVariant = 'cascade' | 'swap' | 'scramble';

interface ReasoningTextProps {
  phrases?: string[];
  variant?: ReasoningTextVariant;
  interval?: number;
  color?: string;
}

const SCRAMBLE_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Cycles through status phrases beside an ASCII/braille loader (beUI ReasoningText).
 */
export function ReasoningText({
  phrases = DEFAULT_PHRASES,
  variant = 'swap',
  interval = 1600,
  color = '#10B981',
}: ReasoningTextProps) {
  const [index, setIndex] = useState(0);
  const [displayText, setDisplayText] = useState(phrases[0] ?? 'Hazırlanıyor');

  useEffect(() => {
    if (phrases.length <= 1) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % phrases.length);
    }, Math.max(600, interval));
    return () => clearInterval(id);
  }, [phrases, interval]);

  useEffect(() => {
    const target = phrases[index] ?? 'Hazırlanıyor';
    if (variant !== 'scramble') {
      setDisplayText(target);
      return;
    }

    let step = 0;
    const totalSteps = 8;
    const id = setInterval(() => {
      step += 1;
      if (step >= totalSteps) {
        setDisplayText(target);
        clearInterval(id);
        return;
      }
      const revealCount = Math.floor((step / totalSteps) * target.length);
      const next = Array.from(target)
        .map((ch, idx) =>
          idx < revealCount || ch === ' '
            ? ch
            : SCRAMBLE_POOL[(step * 5 + idx * 3) % SCRAMBLE_POOL.length],
        )
        .join('');
      setDisplayText(next);
    }, 45);
    return () => clearInterval(id);
  }, [index, phrases, variant]);

  return (
    <View className="flex-row items-center gap-2.5">
      <BeuiLoader variant="ascii-braille" size={18} color={color} />
      <Animated.View
        key={`${index}-${variant}`}
        entering={variant === 'swap' ? FadeInDown.duration(220) : undefined}
        exiting={variant === 'swap' ? FadeOutUp.duration(180) : undefined}
      >
        <ZText weight="semibold" className="text-sm text-foreground">
          {displayText}...
        </ZText>
      </Animated.View>
    </View>
  );
}

interface ThinkingShimmerProps {
  children?: string;
  duration?: number;
  color?: string;
}

/**
 * Quiet breathing shimmer keeping ongoing status readable (beUI ThinkingShimmer).
 */
export function ThinkingShimmer({
  children = 'Hazırlanıyor...',
  duration = 1.6,
  color = '#6EE7B7',
}: ThinkingShimmerProps) {
  const pulse = useSharedValue(0.45);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, {
        duration: Math.max(600, Math.round(duration * 500)),
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [duration, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <ZText weight="bold" style={{ color, fontSize: 13 }}>
        {children}
      </ZText>
    </Animated.View>
  );
}

interface AgentProgressProps {
  label?: string;
  initialSeconds?: number;
  running?: boolean;
  color?: string;
}

/**
 * Activity dot-matrix glyph + verb + live tabular seconds timer (beUI AgentProgress).
 */
export function AgentProgress({
  label = 'Ayrıştırılıyor',
  initialSeconds = 0,
  running = true,
  color = '#10B981',
}: AgentProgressProps) {
  const [elapsed, setElapsed] = useState(initialSeconds);

  useEffect(() => {
    setElapsed(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed((prev) => Number((prev + 0.1).toFixed(1)));
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  return (
    <View
      accessibilityRole="progressbar"
      className="flex-row items-center gap-2 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
    >
      <BeuiLoader variant="dot-matrix" size={16} color={color} />
      <ZText weight="bold" className="text-xs text-foreground">
        {label}
      </ZText>
      <ZText weight="bold" tabular style={{ color, fontSize: 11 }}>
        {elapsed.toFixed(1)}s
      </ZText>
    </View>
  );
}
