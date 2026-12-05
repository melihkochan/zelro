import React from 'react';
import {
  Pressable,
  type PressableProps,
  type PressableStateCallbackType,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { triggerLightHaptic } from '@/lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SpringPressableProps extends PressableProps {
  scaleTo?: number;
  haptic?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function SpringPressable({
  scaleTo = 0.97,
  haptic = true,
  className = '',
  style,
  onPressIn,
  onPressOut,
  onPress,
  children,
  ...rest
}: SpringPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      className={className}
      onPressIn={(event) => {
        scale.value = withSpring(scaleTo, { damping: 18, stiffness: 360 });
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.value = withSpring(1, { damping: 16, stiffness: 320 });
        onPressOut?.(event);
      }}
      onPress={(event) => {
        if (haptic) triggerLightHaptic();
        onPress?.(event);
      }}
      {...rest}
      style={
        typeof style === 'function'
          ? (state: PressableStateCallbackType) => [style(state), animatedStyle]
          : [style, animatedStyle]
      }
    >
      {children}
    </AnimatedPressable>
  );
}
