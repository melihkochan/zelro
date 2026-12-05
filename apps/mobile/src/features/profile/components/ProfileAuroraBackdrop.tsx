import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

interface ProfileAuroraBackdropProps {
  isDark: boolean;
}

/**
 * Edge-to-edge silky emerald-obsidian aurora wave canvas rendered behind the Profile identity hero.
 */
export function ProfileAuroraBackdrop({ isDark }: ProfileAuroraBackdropProps) {
  return (
    <View style={styles.container} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 430" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="auroraBgFade" x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0%" stopColor={isDark ? '#051510' : '#E6FAF2'} stopOpacity="1" />
            <Stop offset="55%" stopColor={isDark ? '#061211' : '#F2FCF7'} stopOpacity="0.92" />
            <Stop offset="100%" stopColor={isDark ? '#06080A' : '#F8FAFC'} stopOpacity="0" />
          </LinearGradient>

          <RadialGradient id="auroraGlow" cx="50%" cy="28%" r="48%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#10B981' : '#34D399'}
              stopOpacity={isDark ? '0.32' : '0.24'}
            />
            <Stop
              offset="55%"
              stopColor={isDark ? '#065F46' : '#6EE7B7'}
              stopOpacity={isDark ? '0.16' : '0.12'}
            />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </RadialGradient>

          <LinearGradient id="silkWaveOne" x1="0" y1="0.2" x2="1" y2="0.8">
            <Stop offset="0%" stopColor="#065F46" stopOpacity={isDark ? '0.04' : '0.05'} />
            <Stop offset="48%" stopColor="#10B981" stopOpacity={isDark ? '0.26' : '0.18'} />
            <Stop offset="100%" stopColor="#059669" stopOpacity={isDark ? '0.04' : '0.05'} />
          </LinearGradient>

          <LinearGradient id="silkWaveTwo" x1="1" y1="0.1" x2="0" y2="0.9">
            <Stop offset="0%" stopColor="#34D399" stopOpacity={isDark ? '0.04' : '0.04'} />
            <Stop offset="52%" stopColor="#059669" stopOpacity={isDark ? '0.24' : '0.16'} />
            <Stop offset="100%" stopColor="#064E3B" stopOpacity={isDark ? '0.03' : '0.03'} />
          </LinearGradient>

          <LinearGradient id="silkWaveThree" x1="0.1" y1="0" x2="0.9" y2="1">
            <Stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <Stop offset="50%" stopColor="#10B981" stopOpacity={isDark ? '0.16' : '0.12'} />
            <Stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Base fade */}
        <Rect x="0" y="0" width="400" height="430" fill="url(#auroraBgFade)" />

        {/* Soft emerald crown halo behind avatar */}
        <Ellipse cx="200" cy="118" rx="185" ry="125" fill="url(#auroraGlow)" />

        {/* Flowing Silk Ribbon 1 */}
        <Path
          d="M-30 148 C 65 72, 165 208, 265 138 C 335 88, 385 104, 430 78 L 430 220 C 350 245, 255 185, 165 232 C 80 276, 15 225, -30 246 Z"
          fill="url(#silkWaveOne)"
        />
        <Path
          d="M-30 148 C 65 72, 165 208, 265 138 C 335 88, 385 104, 430 78"
          stroke={isDark ? 'rgba(52, 211, 153, 0.22)' : 'rgba(16, 185, 129, 0.25)'}
          strokeWidth="1.2"
          fill="none"
        />

        {/* Flowing Silk Ribbon 2 */}
        <Path
          d="M-30 218 C 75 160, 168 112, 272 178 C 342 222, 392 172, 430 156 L 430 296 C 348 320, 258 265, 162 292 C 74 316, 18 286, -30 302 Z"
          fill="url(#silkWaveTwo)"
        />
        <Path
          d="M-30 218 C 75 160, 168 112, 272 178 C 342 222, 392 172, 430 156"
          stroke={isDark ? 'rgba(110, 231, 183, 0.16)' : 'rgba(5, 150, 105, 0.18)'}
          strokeWidth="1"
          fill="none"
        />

        {/* Flowing Silk Ribbon 3 */}
        <Path
          d="M-20 72 C 88 124, 178 46, 286 92 C 344 116, 394 94, 430 112 L 430 164 C 362 152, 280 182, 188 148 C 102 116, 30 148, -20 124 Z"
          fill="url(#silkWaveThree)"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 430,
  },
});
