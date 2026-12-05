import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

export type WaveRevealType = 'vertical' | 'horizontal' | 'center';

export interface WaveRevealProps {
  children: React.ReactNode;
  revealedContent: React.ReactNode;
  revealed: boolean;
  type?: WaveRevealType;
  duration?: number;
  colors?: string[];
  distortion?: number;
  onRevealComplete?: (revealed: boolean) => void;
}

const DEFAULT_COLORS = ['#ffc915', '#7ec4ff', '#eb64a0', '#ffb07a', '#7fd9ee'];
const GATHER_MS = 420;
const LINGER_MS = 900;
const PULL = 0.962;

/**
 * Native 3-phase WaveReveal fallback (iOS / Android):
 * 420ms anticipation pull + gather orb -> 1.6s cubic-bezier(0.3, 0.1, 0.3, 1) curved wave sweep -> 900ms lingering edge glow.
 */
export function WaveReveal({
  children,
  revealedContent,
  revealed,
  type = 'vertical',
  duration = 1.6,
  colors = DEFAULT_COLORS,
  distortion = 26,
  onRevealComplete,
}: WaveRevealProps) {
  const prevRevealedRef = useRef(revealed);
  const boxW = useSharedValue(380);
  const boxH = useSharedValue(480);
  const [boxSize, setBoxSize] = useState({ width: 380, height: 480 });

  const cardScale = useSharedValue(1);
  const gatherOrb = useSharedValue(0);
  const revealProgress = useSharedValue(revealed ? 1 : 0);
  const waveIntensity = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const [overlayActive, setOverlayActive] = useState(revealed);

  useEffect(() => {
    if (prevRevealedRef.current === revealed) return;
    prevRevealedRef.current = revealed;

    if (revealed) {
      setOverlayActive(true);
    }

    const sweepMs = Math.max(600, Math.round(duration * 1000));
    const waveEase = Easing.bezier(0.3, 0.1, 0.3, 1);
    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

    // Phase 1: Anticipation pull toward bottom/origin & gather light orb
    cardScale.value = withSequence(
      withTiming(PULL, { duration: GATHER_MS, easing: easeOut }),
      withSpring(1, { damping: 16, stiffness: 220, mass: 0.7 }),
    );
    gatherOrb.value = withSequence(
      withTiming(1, { duration: GATHER_MS, easing: easeOut }),
      withTiming(0, { duration: 260, easing: Easing.out(Easing.quad) }),
    );

    // Phase 2: Wave sweep after gather anticipation
    revealProgress.value = withDelay(
      GATHER_MS,
      withTiming(revealed ? 1 : 0, {
        duration: sweepMs,
        easing: waveEase,
      }),
    );

    waveIntensity.value = withDelay(
      GATHER_MS,
      withSequence(
        withTiming(1, { duration: Math.round(sweepMs * 0.14), easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: Math.round(sweepMs * 0.52) }),
        withTiming(0, { duration: Math.round(sweepMs * 0.34), easing: Easing.in(Easing.quad) }),
      ),
    );

    // Phase 3: Lingering prismatic edge glow after wave reaches edge
    glowOpacity.value = withDelay(
      GATHER_MS,
      withSequence(
        withTiming(0.95, { duration: Math.round(sweepMs * 0.45) }),
        withTiming(0.85, { duration: Math.round(sweepMs * 0.55) }),
        withTiming(0, { duration: LINGER_MS, easing: Easing.out(Easing.quad) }),
      ),
    );

    const timer = setTimeout(() => {
      if (!revealed) {
        setOverlayActive(false);
      }
      onRevealComplete?.(revealed);
    }, GATHER_MS + sweepMs + LINGER_MS);
    return () => clearTimeout(timer);
  }, [
    revealed,
    duration,
    cardScale,
    gatherOrb,
    revealProgress,
    waveIntensity,
    glowOpacity,
    onRevealComplete,
  ]);

  const rootScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const swellFactor = distortion > 0 ? 0.96 : 1;

  const baseLayerStyle = useAnimatedStyle(() => {
    const p = revealProgress.value;
    return {
      opacity: interpolate(p, [0, 0.55, 0.92, 1], [1, 0.72, 0.12, 0]),
      transform: [{ scale: interpolate(p, [0, 1], [1, swellFactor]) }],
    };
  });

  const revealClipStyle = useAnimatedStyle(() => {
    const p = revealProgress.value;
    if (p <= 0.004) {
      return {
        opacity: 0,
        height: 0,
      };
    }
    if (type === 'horizontal') {
      return {
        opacity: 1,
        width: Math.max(1, p * boxW.value),
        height: boxH.value,
      };
    }
    if (type === 'center') {
      return {
        opacity: 1,
        width: Math.max(1, p * boxW.value),
        height: Math.max(1, p * boxH.value),
        borderRadius: interpolate(p, [0, 0.7, 1], [180, 44, 28]),
      };
    }
    return {
      opacity: 1,
      height: Math.max(1, p * boxH.value),
    };
  });

  const waveFrontStyle = useAnimatedStyle(() => {
    const p = revealProgress.value;
    const vis = waveIntensity.value;
    if (vis <= 0.01) {
      return { opacity: 0 };
    }
    if (type === 'horizontal') {
      return {
        opacity: vis * 0.96,
        transform: [{ translateX: p * boxW.value - 85 }],
      };
    }
    if (type === 'center') {
      return {
        opacity: vis * 0.92,
        transform: [{ scale: 0.35 + p * 1.15 }],
      };
    }
    return {
      opacity: vis * 0.96,
      transform: [{ translateY: -(p * boxH.value) }],
    };
  });

  const gatherOrbStyle = useAnimatedStyle(() => ({
    opacity: gatherOrb.value * 0.72,
    transform: [{ scale: 0.55 + gatherOrb.value * 0.55 }],
  }));

  const edgeGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const gradColors = (colors.length >= 2 ? colors : DEFAULT_COLORS) as [
    string,
    string,
    ...string[],
  ];

  return (
    <Animated.View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          boxW.value = width;
          boxH.value = height;
          if (
            Math.abs(width - boxSize.width) > 2 ||
            Math.abs(height - boxSize.height) > 2
          ) {
            setBoxSize({ width, height });
          }
        }
      }}
      style={[{ position: 'relative', overflow: 'hidden', borderRadius: 28 }, rootScaleStyle]}
    >
      {/* Layer 1: Base View */}
      <Animated.View
        pointerEvents={revealed ? 'none' : 'auto'}
        style={baseLayerStyle}
      >
        {children}
      </Animated.View>

      {/* Layer 2: Spatially Clipped Revealed Content */}
      {overlayActive ? (
        <Animated.View
          pointerEvents={revealed ? 'auto' : 'none'}
          style={[
            type === 'horizontal'
              ? {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  overflow: 'hidden',
                }
              : type === 'center'
                ? {
                    position: 'absolute',
                    alignSelf: 'center',
                    top: '50%',
                    overflow: 'hidden',
                    transform: [{ translateY: -boxSize.height / 2 }],
                  }
                : {
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    overflow: 'hidden',
                  },
            revealClipStyle,
          ]}
        >
          <View
            className="bg-surface"
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              width: boxSize.width,
              height: boxSize.height,
              justifyContent: 'center',
            }}
          >
            {revealedContent}
          </View>
        </Animated.View>
      ) : null}

      {/* Anticipation Gather Orb */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            alignSelf: 'center',
            bottom: -24,
            width: 112,
            height: 112,
            borderRadius: 999,
            backgroundColor: gradColors[0],
          },
          gatherOrbStyle,
        ]}
      />

      {/* Layer 3: Luminous Curved Gradient Wave Front */}
      <Animated.View
        pointerEvents="none"
        style={[
          type === 'horizontal'
            ? {
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: 170,
                justifyContent: 'center',
              }
            : type === 'center'
              ? {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                }
              : {
                  position: 'absolute',
                  left: -12,
                  right: -12,
                  bottom: -82,
                  height: 164,
                  justifyContent: 'center',
                },
          waveFrontStyle,
        ]}
      >
        <LinearGradient
          colors={['transparent', ...gradColors, 'transparent']}
          start={type === 'horizontal' ? { x: 0, y: 0.5 } : { x: 0.5, y: 0 }}
          end={type === 'horizontal' ? { x: 1, y: 0.5 } : { x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {type === 'vertical' ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 44, height: 68 }}>
            <Svg
              width="100%"
              height={68}
              viewBox="0 0 400 68"
              preserveAspectRatio="none"
            >
              <Defs>
                <SvgLinearGradient id="zelroWaveCrestGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={gradColors[0]} stopOpacity="0.95" />
                  <Stop
                    offset="0.33"
                    stopColor={gradColors[1] ?? gradColors[0]}
                    stopOpacity="0.98"
                  />
                  <Stop
                    offset="0.66"
                    stopColor={gradColors[2] ?? gradColors[1] ?? gradColors[0]}
                    stopOpacity="0.98"
                  />
                  <Stop
                    offset="1"
                    stopColor={gradColors[gradColors.length - 1] ?? gradColors[0]}
                    stopOpacity="0.95"
                  />
                </SvgLinearGradient>
              </Defs>
              <Path
                d="M0 30 Q 100 4, 200 28 T 400 24 L 400 68 Q 300 50, 200 58 T 0 54 Z"
                fill="url(#zelroWaveCrestGrad)"
                opacity={0.78}
              />
              <Path
                d="M0 30 Q 100 4, 200 28 T 400 24"
                stroke="#FFFFFF"
                strokeWidth={2.5}
                strokeOpacity={0.72}
                fill="none"
              />
            </Svg>
          </View>
        ) : null}
      </Animated.View>

      {/* Layer 4: Lingering Prismatic Edge Glow */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 28,
            borderWidth: 2,
            borderColor: gradColors[0],
          },
          edgeGlowStyle,
        ]}
      />
    </Animated.View>
  );
}
