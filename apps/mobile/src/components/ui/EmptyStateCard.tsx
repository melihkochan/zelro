import { Button } from 'heroui-native';
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';

interface EmptyStateCardProps {
  variant?: 'archive' | 'folder' | 'search';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Custom obsidian-emerald SVG illustration card for empty archive, filter, and search states.
 */
export function EmptyStateCard({
  variant = 'archive',
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  return (
    <View className="rounded-3xl bg-surface border border-border p-6 items-center gap-3.5 overflow-hidden relative">
      <SpecularHighlight tintColor="rgba(52, 211, 153, 0.30)" />

      <View style={{ width: 112, height: 92, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width="112" height="92" viewBox="0 0 112 92">
          <Defs>
            <LinearGradient id="emptyCardGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
              <Stop offset="100%" stopColor="#065F46" stopOpacity="0.08" />
            </LinearGradient>
          </Defs>

          {/* Concentric Emerald Radar Rings */}
          <Circle cx="56" cy="46" r="42" stroke="rgba(16,185,129,0.14)" strokeWidth="1" fill="none" />
          <Circle cx="56" cy="46" r="30" stroke="rgba(52,211,153,0.22)" strokeWidth="1" strokeDasharray="3 3" fill="none" />

          {/* Accent Sparkle Dots */}
          <Circle cx="20" cy="22" r="2.2" fill="#34D399" opacity="0.65" />
          <Circle cx="94" cy="26" r="1.8" fill="#10B981" opacity="0.55" />
          <Circle cx="88" cy="70" r="2.4" fill="#34D399" opacity="0.45" />

          {variant === 'archive' ? (
            <>
              {/* Stacked Archived Cards + Checkmark */}
              <Rect x="29" y="21" width="54" height="36" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(148,163,184,0.24)" strokeWidth="1.2" />
              <Rect x="24" y="29" width="64" height="40" rx="10" fill="url(#emptyCardGrad)" stroke="#10B981" strokeWidth="1.4" />
              <Path d="M40 41 H72" stroke="rgba(255,255,255,0.38)" strokeWidth="2.2" strokeLinecap="round" />
              <Circle cx="56" cy="54" r="8" fill="#10B981" />
              <Path d="M52.5 54 L55 56.5 L59.8 51.5" stroke="#03150E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </>
          ) : variant === 'folder' ? (
            <>
              {/* Open Folder + Plus Sparkle */}
              <Path
                d="M24 31 C24 27 27 24 31 24 H45 L51 30 H81 C85 30 88 33 88 37 V63 C88 67 85 70 81 70 H31 C27 70 24 67 24 63 Z"
                fill="url(#emptyCardGrad)"
                stroke="#10B981"
                strokeWidth="1.4"
              />
              <Circle cx="56" cy="51" r="9" fill="#10B981" />
              <Path d="M56 46.5 V55.5 M51.5 51 H60.5" stroke="#03150E" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              {/* Magnifying Lens */}
              <Circle cx="52" cy="42" r="18" fill="url(#emptyCardGrad)" stroke="#10B981" strokeWidth="1.8" />
              <Path d="M65 55 L78 68" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
              <Path d="M46 42 H58" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </Svg>
      </View>

      <View className="items-center gap-1.5">
        <ZText weight="bold" className="text-sm text-foreground text-center">
          {title}
        </ZText>
        {description ? (
          <ZText weight="medium" className="text-xs text-muted text-center leading-5 max-w-[280px]">
            {description}
          </ZText>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <Button variant="secondary" size="sm" onPress={onAction}>
          <Button.Label>{actionLabel}</Button.Label>
        </Button>
      ) : null}
    </View>
  );
}
