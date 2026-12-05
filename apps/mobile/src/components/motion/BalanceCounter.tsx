import { formatMinorUnits } from '@zelro/shared';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { ZText, type ZFontWeight } from '@/components/ui/ZText';
import type { DisplayCurrency } from '@/features/groups/store/useDemoWorkspaceStore';

interface BalanceCounterProps {
  amountMinor: number;
  currency: DisplayCurrency;
  hidden?: boolean;
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

interface RollingDigitProps {
  digit: number;
  fontSize: number;
  lineHeight: number;
  color: string;
  weight: ZFontWeight;
}

function RollingDigit({
  digit,
  fontSize,
  lineHeight,
  color,
  weight,
}: RollingDigitProps) {
  const translateY = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    translateY.value = withSpring(-digit * lineHeight, {
      damping: 16,
      stiffness: 190,
      mass: 0.78,
    });
  }, [digit, lineHeight, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View
      style={{
        height: lineHeight,
        overflow: 'hidden',
      }}
    >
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

interface RollingTextProps {
  value: string;
  fontSize: number;
  lineHeight: number;
  color: string;
  weight: ZFontWeight;
  letterSpacing?: number;
}

function RollingText({
  value,
  fontSize,
  lineHeight,
  color,
  weight,
  letterSpacing = -0.4,
}: RollingTextProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {Array.from(value).map((char, idx) => {
        const numeric = char >= '0' && char <= '9' ? Number(char) : null;
        if (numeric !== null) {
          return (
            <RollingDigit
              key={`d-${idx}`}
              digit={numeric}
              fontSize={fontSize}
              lineHeight={lineHeight}
              color={color}
              weight={weight}
            />
          );
        }

        return (
          <ZText
            key={`s-${idx}-${char}`}
            weight={weight}
            tabular
            style={{
              fontSize,
              lineHeight,
              height: lineHeight,
              color,
              letterSpacing,
              includeFontPadding: false,
            }}
          >
            {char}
          </ZText>
        );
      })}
    </View>
  );
}

export function BalanceCounter({
  amountMinor,
  currency,
  hidden = false,
  className = '',
}: BalanceCounterProps) {
  const pulse = useSharedValue(0.97);

  useEffect(() => {
    pulse.value = 0.97;
    pulse.value = withSpring(1, { damping: 14, stiffness: 220 });
  }, [amountMinor, currency, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (hidden) {
    return (
      <Animated.View entering={FadeInDown.duration(220)}>
        <Animated.View style={animStyle}>
          <ZText
            weight="extrabold"
            tabular
            style={{ color: '#FFFFFF', fontSize: 30, lineHeight: 36 }}
            className={`tracking-tight ${className}`}
          >
            ••••••
          </ZText>
        </Animated.View>
      </Animated.View>
    );
  }

  const prefix = amountMinor > 0 ? '+' : amountMinor < 0 ? '-' : '';
  const formatted = formatMinorUnits(Math.abs(amountMinor), currency, 'tr-TR');
  const commaIdx = formatted.lastIndexOf(',');
  const majorPart = commaIdx > -1 ? formatted.slice(0, commaIdx) : formatted;
  const minorPart = commaIdx > -1 ? formatted.slice(commaIdx) : '';

  const majorColor = amountMinor >= 0 ? '#FFFFFF' : '#FDA4AF';
  const minorColor = amountMinor >= 0 ? '#6EE7B7' : '#FDA4AF';

  return (
    <Animated.View entering={FadeInDown.duration(220)}>
      <Animated.View style={animStyle}>
        <View
          accessibilityLabel={`${prefix}${formatted}`}
          className={`flex-row items-baseline ${className}`}
        >
          <RollingText
            value={`${prefix}${majorPart}`}
            fontSize={31}
            lineHeight={38}
            color={majorColor}
            weight="extrabold"
          />
          {minorPart ? (
            <RollingText
              value={minorPart}
              fontSize={18}
              lineHeight={24}
              color={minorColor}
              weight="bold"
              letterSpacing={0}
            />
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}
