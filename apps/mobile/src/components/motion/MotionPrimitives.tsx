import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Surface } from 'heroui-native';
import React, { useEffect } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useUniwind } from 'uniwind';

interface MotionCardProps {
  index?: number;
  enableLayout?: boolean;
  style?: ViewStyle;
  children: React.ReactNode;
}

/**
 * Staggered spring entrance & optional layout glide container.
 * Uses explicit `style` on Animated.View so iOS/Android Expo Go never collapses.
 */
export function MotionCard({
  index = 0,
  enableLayout = false,
  style,
  children,
}: MotionCardProps) {
  const cappedDelay = Math.min(index, 8) * 45;

  return (
    <Animated.View
      entering={FadeInDown.delay(cappedDelay)
        .springify()
        .damping(18)
        .stiffness(210)
        .mass(0.8)}
      layout={
        enableLayout && Platform.OS !== 'web'
          ? LinearTransition.springify().damping(20).stiffness(220)
          : undefined
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}

interface SpecularHighlightProps {
  tintColor?: string;
}

/**
 * 1px top-edge specular light sheen inspired by Linear / Apple glass cards.
 */
export function SpecularHighlight({ tintColor }: SpecularHighlightProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const peak = tintColor ?? (isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.24)');

  return (
    <LinearGradient
      colors={['transparent', peak, 'transparent']}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 16,
        right: 16,
        height: 1.2,
        zIndex: 10,
      }}
    />
  );
}

interface SpecularCardProps {
  className?: string;
  style?: ViewStyle;
  highlightColor?: string;
  children: React.ReactNode;
}

export function SpecularCard({
  className = '',
  style,
  highlightColor,
  children,
}: SpecularCardProps) {
  return (
    <View
      className={`rounded-3xl bg-surface border border-border overflow-hidden relative ${className}`}
      style={style}
    >
      <SpecularHighlight tintColor={highlightColor} />
      {children}
    </View>
  );
}

interface LivePulseDotProps {
  size?: number;
  color?: string;
}

/**
 * Radar-style live pulse beacon with zero className on Animated.View.
 */
export function LivePulseDot({ size = 7, color = '#10B981' }: LivePulseDotProps) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(2.15, { duration: 1350, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
  }, [pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: Math.max(0, 1.35 - pulse.value * 0.62),
  }));

  return (
    <View
      style={{
        width: size * 2,
        height: size * 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      pointerEvents="none"
    >
      <Animated.View
        style={[
          haloStyle,
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

interface AnimatedSheetProps {
  visible: boolean;
  onClose: () => void;
  maxWidth?: number;
  specularColor?: string;
  children: React.ReactNode;
}

/**
 * In-tree frosted-blur bottom sheet overlay with scrollable maxHeight, keyboard avoidance,
 * and tap-outside dismissal. Avoids iOS UIKit Modal-to-Modal presentation deadlocks.
 */
export function AnimatedSheet({
  visible,
  onClose,
  maxWidth = 430,
  specularColor = 'rgba(52, 211, 153, 0.35)',
  children,
}: AnimatedSheetProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetMaxHeight = Math.max(360, Math.round(windowHeight * 0.84));

  useEffect(() => {
    if (!visible || Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, visible]);

  if (!visible) return null;

  const webBackdropBlurStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        } as ViewStyle)
      : {};

  const webSheetBlurStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(26px) saturate(160%)',
          WebkitBackdropFilter: 'blur(26px) saturate(160%)',
          backgroundColor: isLight
            ? 'rgba(255, 255, 255, 0.92)'
            : 'rgba(12, 16, 22, 0.90)',
        } as ViewStyle)
      : {};

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(140)}
      style={[
        {
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 800,
          elevation: 30,
          backgroundColor: isLight
            ? 'rgba(15, 23, 42, 0.36)'
            : 'rgba(2, 6, 10, 0.64)',
          justifyContent: 'flex-end',
          alignItems: 'center',
        },
        webBackdropBlurStyle,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={35}
          tint={isLight ? 'light' : 'dark'}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}

      <Pressable
        accessibilityLabel="Paneli Kapat"
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ width: '100%', maxWidth, justifyContent: 'flex-end' }}
        pointerEvents="box-none"
      >
        <Animated.View
          entering={SlideInDown.springify().damping(22).stiffness(240).mass(0.85)}
          style={{ width: '100%', maxHeight: sheetMaxHeight }}
        >
          <Surface
            variant="default"
            style={[{ maxHeight: sheetMaxHeight }, webSheetBlurStyle]}
            className="rounded-t-4xl bg-surface border-t border-x border-border-strong pt-3.5 overflow-hidden relative"
          >
            <SpecularHighlight tintColor={specularColor} />
            <View className="items-center pb-2">
              <View className="h-1 w-10 rounded-full bg-separator" />
            </View>
            <ScrollView
              bounces={false}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 4,
                paddingBottom: Math.max(insets.bottom, 22) + 12,
                gap: 16,
              }}
            >
              {children}
            </ScrollView>
          </Surface>
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}
