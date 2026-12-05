import React, { useEffect, useId, useMemo } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

interface SparklineAreaChartProps {
  values: readonly number[];
  width?: number;
  height?: number;
  strokeColor?: string;
  gradientTopColor?: string;
  showPulseDot?: boolean;
}

function buildSmoothPaths(
  values: readonly number[],
  width: number,
  height: number,
) {
  if (values.length < 2) {
    return { linePath: '', areaPath: '', lastX: width, lastY: height / 2 };
  }

  const padX = 4;
  const padY = 6;
  const usableW = Math.max(1, width - padX * 2);
  const usableH = Math.max(1, height - padY * 2);

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || 1;

  const points = values.map((v, idx) => {
    const x = padX + (idx / (values.length - 1)) * usableW;
    const y = padY + (1 - (v - minVal) / span) * usableH;
    return { x, y };
  });

  let linePath = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const cx = ((prev.x + curr.x) / 2).toFixed(2);
    linePath += ` C ${cx} ${prev.y.toFixed(2)}, ${cx} ${curr.y.toFixed(2)}, ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
  }

  const last = points[points.length - 1]!;
  const first = points[0]!;
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;

  return { linePath, areaPath, lastX: last.x, lastY: last.y };
}

export function SparklineAreaChart({
  values,
  width = 136,
  height = 56,
  strokeColor = '#34D399',
  gradientTopColor = '#10B981',
  showPulseDot = true,
}: SparklineAreaChartProps) {
  const gradId = useId().replace(/:/g, '');
  const pulse = useSharedValue(1);
  const revealY = useSharedValue(6);
  const revealOpacity = useSharedValue(0.35);

  const valuesKey = values.join(',');

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1.85, { duration: 1150, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [pulse]);

  useEffect(() => {
    revealY.value = 6;
    revealOpacity.value = 0.35;
    revealY.value = withSpring(0, { damping: 16, stiffness: 200 });
    revealOpacity.value = withTiming(1, { duration: 280 });
  }, [valuesKey, revealOpacity, revealY]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: Math.max(0, 2.15 - pulse.value),
  }));

  const chartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: revealY.value }],
    opacity: revealOpacity.value,
  }));

  const { linePath, areaPath, lastX, lastY } = useMemo(
    () => buildSmoothPaths(values, width, height),
    [values, width, height],
  );

  return (
    <Animated.View style={[{ width, height, position: 'relative' }, chartAnimStyle]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={gradientTopColor} stopOpacity="0.45" />
            <Stop offset="100%" stopColor={gradientTopColor} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>
        {areaPath ? <Path d={areaPath} fill={`url(#${gradId})`} /> : null}
        {linePath ? (
          <Path
            d={linePath}
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
      </Svg>

      {showPulseDot ? (
        <View
          style={{
            position: 'absolute',
            left: lastX - 6,
            top: lastY - 6,
            width: 12,
            height: 12,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pointerEvents="none"
        >
          <Animated.View
            style={[
              pulseStyle,
              {
                position: 'absolute',
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: strokeColor,
              },
            ]}
          />
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: '#FFFFFF',
              borderWidth: 2,
              borderColor: strokeColor,
            }}
          />
        </View>
      ) : null}
    </Animated.View>
  );
}
