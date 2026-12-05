import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  FadeOutDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useUniwind } from 'uniwind';
import { ZText, type ZFontWeight } from '@/components/ui/ZText';

interface DigitSwapProps {
  value: string | number;
  animationKey?: string | number;
  direction?: 'up' | 'down';
  stagger?: number;
  suffixLength?: number;
  fontSize?: number;
  color?: string;
  suffixColor?: string;
  weight?: ZFontWeight;
}

/**
 * Fixed-slot character & mask glyph swapper with staggered slide & suffix emphasis (beUI DigitSwap).
 */
export function DigitSwap({
  value,
  animationKey,
  direction = 'up',
  stagger = 0.012,
  suffixLength = 4,
  fontSize = 18,
  color,
  suffixColor = '#10B981',
  weight = 'extrabold',
}: DigitSwapProps) {
  const { theme } = useUniwind();
  const resolvedColor = color ?? (theme === 'light' ? '#0F172A' : '#F8FAFC');
  const chars = Array.from(String(value));
  const suffixStart = Math.max(0, chars.length - suffixLength);

  return (
    <View className="flex-row flex-wrap items-center">
      {chars.map((ch, idx) => {
        const isSuffix = idx >= suffixStart && suffixLength > 0;
        const delayMs = Math.round(idx * stagger * 1000);
        const entering =
          direction === 'up'
            ? FadeInUp.duration(180).delay(delayMs)
            : FadeInDown.duration(180).delay(delayMs);
        const exiting =
          direction === 'up'
            ? FadeOutUp.duration(140)
            : FadeOutDown.duration(140);

        return (
          <Animated.View
            key={`${animationKey ?? 'ds'}-${idx}-${ch}`}
            entering={entering}
            exiting={exiting}
            style={{ minWidth: ch === ' ' ? 6 : undefined }}
          >
            <ZText
              weight={weight}
              tabular
              style={{
                fontSize,
                color: isSuffix ? suffixColor : resolvedColor,
                letterSpacing: 1,
              }}
            >
              {ch}
            </ZText>
          </Animated.View>
        );
      })}
    </View>
  );
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function TickerReelDigit({
  digit,
  fontSize,
  lineHeight,
  color,
  weight,
}: {
  digit: number;
  fontSize: number;
  lineHeight: number;
  color: string;
  weight: ZFontWeight;
}) {
  const translateY = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    translateY.value = withSpring(-digit * lineHeight, {
      damping: 16,
      stiffness: 175,
      mass: 0.8,
    });
  }, [digit, lineHeight, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      <Animated.View style={animStyle}>
        {DIGITS.map((num) => (
          <ZText
            key={num}
            weight={weight}
            tabular
            style={{
              fontSize,
              lineHeight,
              height: lineHeight,
              color,
              includeFontPadding: false,
            }}
          >
            {num}
          </ZText>
        ))}
      </Animated.View>
    </View>
  );
}

interface NumberTickerProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  format?: (value: number) => string;
  fontSize?: number;
  color?: string;
  weight?: ZFontWeight;
}

/**
 * Slot-machine rolling digit ticker with locale or custom formatting (beUI NumberTicker).
 */
export function NumberTicker({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  format,
  fontSize = 26,
  color,
  weight = 'extrabold',
}: NumberTickerProps) {
  const { theme } = useUniwind();
  const resolvedColor = color ?? (theme === 'light' ? '#0F172A' : '#F8FAFC');
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const formatted = format
    ? format(rounded)
    : rounded.toLocaleString('tr-TR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
  const text = `${prefix}${formatted}${suffix}`;
  const lineHeight = Math.round(fontSize * 1.2);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {Array.from(text).map((ch, idx) => {
        const numeric = ch >= '0' && ch <= '9' ? Number(ch) : null;
        if (numeric === null) {
          return (
            <ZText
              key={`sep-${idx}-${ch}`}
              weight={weight}
              tabular
              style={{ fontSize, lineHeight, color: resolvedColor }}
            >
              {ch}
            </ZText>
          );
        }
        return (
          <TickerReelDigit
            key={`pos-${idx}`}
            digit={numeric}
            fontSize={fontSize}
            lineHeight={lineHeight}
            color={resolvedColor}
            weight={weight}
          />
        );
      })}
    </View>
  );
}

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  format?: (n: number) => string;
  fontSize?: number;
  color?: string;
  weight?: ZFontWeight;
}

/**
 * Smooth eased count-up number from previous value to target (beUI AnimatedNumber).
 */
export function AnimatedNumber({
  value,
  duration = 0.9,
  format = (n) => Math.round(n).toLocaleString('tr-TR'),
  fontSize = 26,
  color,
  weight = 'extrabold',
}: AnimatedNumberProps) {
  const { theme } = useUniwind();
  const resolvedColor = color ?? (theme === 'light' ? '#0F172A' : '#F8FAFC');
  const [shown, setShown] = useState(value);
  const previousRef = React.useRef(value);

  useEffect(() => {
    const startVal = previousRef.current;
    const endVal = value;
    if (startVal === endVal) {
      setShown(endVal);
      return;
    }

    const totalMs = Math.max(200, Math.round(duration * 1000));
    const startedAt = Date.now();
    let timerId: ReturnType<typeof setInterval>;

    timerId = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const t = Math.min(1, elapsed / totalMs);
      const eased = Easing.out(Easing.cubic)(t);
      const next = startVal + (endVal - startVal) * eased;
      setShown(next);
      if (t >= 1) {
        previousRef.current = endVal;
        clearInterval(timerId);
      }
    }, 24);

    return () => {
      previousRef.current = endVal;
      clearInterval(timerId);
    };
  }, [value, duration]);

  return (
    <ZText weight={weight} tabular style={{ fontSize, color: resolvedColor }}>
      {format(shown)}
    </ZText>
  );
}
