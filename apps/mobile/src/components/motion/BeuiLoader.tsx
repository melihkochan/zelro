import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';
import { ZText } from '@/components/ui/ZText';

export const LOADER_VARIANTS = [
  'spinner',
  'dots',
  'bars',
  'dot-matrix',
  'dither',
  'morph',
  'comet',
  'metaballs',
  'newton',
  'helix',
  'scramble',
  'percent',
  'ascii',
  'ascii-line',
  'ascii-braille',
  'ascii-blocks',
  'ascii-bounce',
] as const;

export type BeuiLoaderVariant = (typeof LOADER_VARIANTS)[number] | 'random';

export interface BeuiLoaderProps {
  variant?: BeuiLoaderVariant;
  size?: number;
  speed?: number;
  color?: string;
  label?: string;
}

const ASCII_SETS: Record<string, readonly string[]> = {
  ascii: ['|', '/', '—', '\\'],
  'ascii-line': ['[=   ]', '[ =  ]', '[  = ]', '[   =]'],
  'ascii-braille': ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
  'ascii-blocks': ['▖', '▘', '▝', '▗'],
  'ascii-bounce': ['⠁', '⠂', '⠄', '⡀', '⢀', '⠠', '⠐', '⠈'],
};

const DITHER_FRAMES = ['░▒▓', '▒▓█', '▓█▓', '█▓▒', '▓▒░', '▒░▒'];
const SCRAMBLE_GLYPHS = '01ZLRX#%@';

/**
 * Multi-variant animated loader supporting all 17 beUI variants + `'random'` selection on mount.
 */
export function BeuiLoader({
  variant = 'random',
  size = 24,
  speed = 1,
  color = '#10B981',
  label,
}: BeuiLoaderProps) {
  const pickedRef = useRef<Exclude<BeuiLoaderVariant, 'random'>>(
    variant === 'random'
      ? LOADER_VARIANTS[Math.floor(Math.random() * LOADER_VARIANTS.length)] ?? 'ascii-braille'
      : variant,
  );
  const resolved = variant === 'random' ? pickedRef.current : variant;

  const spin = useSharedValue(0);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    spin.value = 0;
    spin.value = withRepeat(
      withTiming(360, {
        duration: Math.max(450, Math.round(950 * speed)),
        easing: Easing.linear,
      }),
      -1,
      false,
    );
  }, [speed, spin]);

  const isFrameAnimated = useMemo(
    () =>
      resolved.startsWith('ascii') ||
      resolved === 'dither' ||
      resolved === 'scramble' ||
      resolved === 'percent' ||
      resolved === 'dots' ||
      resolved === 'bars' ||
      resolved === 'dot-matrix' ||
      resolved === 'morph' ||
      resolved === 'newton' ||
      resolved === 'helix',
    [resolved],
  );

  useEffect(() => {
    if (!isFrameAnimated) return;
    const intervalMs = Math.max(70, Math.round(115 * speed));
    const id = setInterval(() => {
      setFrame((f) => (f + 1) % 100);
    }, intervalMs);
    return () => clearInterval(id);
  }, [isFrameAnimated, speed]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const asciiSet = ASCII_SETS[resolved];
  if (asciiSet) {
    const ch = asciiSet[frame % asciiSet.length] ?? asciiSet[0];
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label ?? 'Yükleniyor'}
        style={{
          minWidth: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ZText
          weight="bold"
          tabular
          style={{
            color,
            fontSize: Math.max(12, Math.round(size * 0.65)),
            lineHeight: size,
          }}
        >
          {ch}
        </ZText>
      </View>
    );
  }

  if (resolved === 'dither') {
    return (
      <View style={{ minWidth: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <ZText weight="bold" tabular style={{ color, fontSize: Math.max(11, Math.round(size * 0.48)) }}>
          {DITHER_FRAMES[frame % DITHER_FRAMES.length]}
        </ZText>
      </View>
    );
  }

  if (resolved === 'scramble') {
    const g1 = SCRAMBLE_GLYPHS[(frame * 3) % SCRAMBLE_GLYPHS.length];
    const g2 = SCRAMBLE_GLYPHS[(frame * 5 + 2) % SCRAMBLE_GLYPHS.length];
    const g3 = SCRAMBLE_GLYPHS[(frame * 7 + 4) % SCRAMBLE_GLYPHS.length];
    return (
      <View style={{ minWidth: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <ZText weight="bold" tabular style={{ color, fontSize: Math.max(11, Math.round(size * 0.48)) }}>
          {`${g1}${g2}${g3}`}
        </ZText>
      </View>
    );
  }

  if (resolved === 'percent') {
    const pct = ((frame * 7) % 99) + 1;
    return (
      <View style={{ minWidth: size + 8, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <ZText weight="extrabold" tabular style={{ color, fontSize: Math.max(10, Math.round(size * 0.44)) }}>
          {pct}%
        </ZText>
      </View>
    );
  }

  if (resolved === 'dots' || resolved === 'newton') {
    const activeIdx = frame % 3;
    const dotSize = Math.max(4, Math.round(size * 0.22));
    return (
      <View style={{ height: size, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: color,
              opacity: i === activeIdx ? 1 : 0.32,
              transform: [{ scale: i === activeIdx ? 1.2 : 0.9 }],
            }}
          />
        ))}
      </View>
    );
  }

  if (resolved === 'bars' || resolved === 'helix') {
    const heights = [0.4, 0.95, 0.55, 0.85];
    const barW = Math.max(2.5, size * 0.13);
    return (
      <View style={{ height: size, flexDirection: 'row', alignItems: 'center', gap: 2.5 }}>
        {heights.map((base, idx) => {
          const factor = heights[(idx + frame) % heights.length] ?? base;
          return (
            <View
              key={idx}
              style={{
                width: barW,
                height: Math.max(4, size * factor),
                borderRadius: 99,
                backgroundColor: color,
              }}
            />
          );
        })}
      </View>
    );
  }

  if (resolved === 'dot-matrix') {
    const cell = Math.max(3, Math.round(size * 0.2));
    const active = frame % 9;
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const idx = r * 3 + c;
            const on = idx === active || idx === (active + 1) % 9;
            return (
              <Rect
                key={idx}
                x={3 + c * 7}
                y={3 + r * 7}
                width={cell > 4 ? 4 : cell}
                height={cell > 4 ? 4 : cell}
                rx={1.5}
                fill={color}
                opacity={on ? 1 : 0.25}
              />
            );
          }),
        )}
      </Svg>
    );
  }

  if (resolved === 'morph' || resolved === 'metaballs') {
    const phase = frame % 2 === 0;
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={phase ? 9 : 11} cy={12} r={phase ? 4.5 : 5.2} fill={color} opacity={0.9} />
        <Circle cx={phase ? 15 : 13} cy={12} r={phase ? 5.2 : 4.2} fill={color} opacity={0.6} />
      </Svg>
    );
  }

  // Spinner & Comet rotating arc
  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
        spinStyle,
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Yükleniyor'}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={9}
          stroke={color}
          strokeOpacity={0.22}
          strokeWidth={2.6}
          fill="none"
        />
        <Circle
          cx={12}
          cy={12}
          r={9}
          stroke={color}
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeDasharray={resolved === 'comet' ? '26 32' : '16 42'}
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}
