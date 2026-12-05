import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface ShimmerSkeletonProps {
  className?: string;
  height?: number;
  width?: number | `${number}%`;
  roundedClassName?: string;
}

export function ShimmerSkeleton({
  className = '',
  height = 18,
  width = '100%',
  roundedClassName = 'rounded-xl',
}: ShimmerSkeletonProps) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.75, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[{ height, width }, animatedStyle]}>
      <View className={`flex-1 bg-surface-elevated ${roundedClassName} ${className}`} />
    </Animated.View>
  );
}
