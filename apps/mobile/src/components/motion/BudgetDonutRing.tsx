import React, { useEffect, useId, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ZText } from '@/components/ui/ZText';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface BudgetDonutRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  segments?: DonutSegment[];
  centerTitle?: string;
  centerSubtitle?: string;
}

export function BudgetDonutRing({
  percent,
  size = 128,
  strokeWidth = 12,
  label = 'Harcandı',
  segments,
  centerTitle,
  centerSubtitle,
}: BudgetDonutRingProps) {
  const gradId = useId().replace(/:/g, '');
  const clampedTarget = Math.max(0, Math.min(100, percent));
  const [animatedPercent, setAnimatedPercent] = useState(0);
  const [sweepProgress, setSweepProgress] = useState(0);

  useEffect(() => {
    let frameId = 0;
    const start = animatedPercent;
    const diff = clampedTarget - start;
    const duration = 560;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedPercent(start + diff * eased);
      setSweepProgress(eased);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clampedTarget, segments?.length]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedPercent / 100) * circumference;

  const segmentArcs = useMemo(() => {
    if (!segments || segments.length === 0) return [];
    const total = Math.max(
      1,
      segments.reduce((s, item) => s + Math.max(0, item.value), 0),
    );
    const gapPx = segments.length > 1 ? 4 : 0;
    let cumulative = 0;
    return segments.map((seg) => {
      const share = Math.max(0, seg.value) / total;
      const rawLength = share * circumference * sweepProgress;
      const visibleLength = Math.max(0, rawLength - gapPx);
      const dashOffset = -(cumulative * circumference * sweepProgress);
      cumulative += share;
      return {
        ...seg,
        visibleLength,
        dashOffset,
      };
    });
  }, [segments, circumference, sweepProgress]);

  const isWarning = clampedTarget >= 85;
  const hasMultiSegments = segmentArcs.length > 0;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ transform: [{ rotate: '-90deg' }] }}
      >
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop
              offset="0%"
              stopColor={isWarning ? '#F59E0B' : '#34D399'}
            />
            <Stop
              offset="100%"
              stopColor={isWarning ? '#F43F5E' : '#059669'}
            />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        {hasMultiSegments ? (
          segmentArcs.map((arc) => (
            <Circle
              key={arc.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={arc.color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${arc.visibleLength} ${circumference}`}
              strokeDashoffset={arc.dashOffset}
              fill="none"
            />
          ))
        ) : (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            fill="none"
          />
        )}
      </Svg>

      <View className="absolute items-center justify-center px-2">
        <ZText
          weight="extrabold"
          tabular
          className={centerTitle ? 'text-lg text-foreground' : 'text-2xl text-foreground'}
          numberOfLines={1}
        >
          {centerTitle ?? `%${Math.round(animatedPercent)}`}
        </ZText>
        <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
          {centerSubtitle ?? label}
        </ZText>
      </View>
    </View>
  );
}
