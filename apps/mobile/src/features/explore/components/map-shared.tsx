import type { PlaceCategory } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BedDouble,
  Camera,
  Coffee,
  Compass,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Trees,
  Utensils,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useUniwind } from 'uniwind';
import { MemberAvatarCircle } from '@/components/motion/AnimatedAvatarGroup';
import { ZText } from '@/components/ui/ZText';
import { CATEGORY_COLOR } from './map-constants';
import type { ZelroVectorMapProps } from './ZelroVectorMap.types';

export { CATEGORY_COLOR };

export function renderCategoryGlyph(category: PlaceCategory, size = 13, color = '#FFFFFF') {
  switch (category) {
    case 'cafe':
      return <Coffee size={size} color={color} />;
    case 'restaurant':
      return <Utensils size={size} color={color} />;
    case 'nature':
      return <Trees size={size} color={color} />;
    case 'photo_spot':
      return <Camera size={size} color={color} />;
    case 'hotel':
      return <BedDouble size={size} color={color} />;
    case 'nightlife':
      return <Sparkles size={size} color={color} />;
    default:
      return <Compass size={size} color={color} />;
  }
}

/**
 * Interactive vector cartographic canvas for Expo Go & offline/WebGL-fallback rendering.
 * Native EAS builds can swap ZelroVectorMap.tsx for `@maplibre/maplibre-react-native` without changing callers.
 */
export function ZelroVectorMapCanvas({
  places,
  friends,
  routeStops,
  selectedPlaceId,
  center,
  zoom = 12,
  height = 300,
  onSelectPlace,
  onSelectFriend,
}: ZelroVectorMapProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const [boxWidth, setBoxWidth] = useState(360);
  const [localZoomOffset, setLocalZoomOffset] = useState(0);

  const effectiveZoom = Math.max(4, Math.min(16, zoom + localZoomOffset));
  const lngSpan = (360 / Math.pow(2, effectiveZoom)) * 1.8;
  const latSpan = lngSpan * 0.72;

  const project = (lng: number, lat: number) => {
    const nx = 0.5 + (lng - center[0]) / lngSpan;
    const ny = 0.5 - (lat - center[1]) / latSpan;
    return {
      x: Math.max(24, Math.min(boxWidth - 24, nx * boxWidth)),
      y: Math.max(28, Math.min(height - 32, ny * height)),
      inView: nx >= -0.2 && nx <= 1.2 && ny >= -0.2 && ny <= 1.2,
    };
  };

  const routePathD = useMemo(() => {
    if (!routeStops || routeStops.length < 2) return '';
    return routeStops
      .map((stop, idx) => {
        const pt = project(stop.longitude, stop.latitude);
        return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeStops, center[0], center[1], effectiveZoom, boxWidth, height]);

  return (
    <View
      onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: 24, overflow: 'hidden', position: 'relative' }}
      className="border border-border-secondary"
    >
      <LinearGradient
        colors={isLight ? ['#E2E8F0', '#EEF2F7'] : ['#09131C', '#0B0F17', '#080B10']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />

      {/* Topographic Vector Grid + Route Line */}
      <Svg width={boxWidth} height={height} style={{ position: 'absolute', inset: 0 }}>
        <Defs>
          <RadialGradient id="mapGlow" cx="50%" cy="48%" r="55%">
            <Stop offset="0%" stopColor="#10B981" stopOpacity={isLight ? '0.12' : '0.16'} />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={boxWidth} height={height} fill="url(#mapGlow)" />

        {Array.from({ length: 7 }).map((_, idx) => {
          const yPos = ((idx + 1) * height) / 8;
          return (
            <Line
              key={`h-${idx}`}
              x1={0}
              y1={yPos}
              x2={boxWidth}
              y2={yPos}
              stroke={isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.05)'}
              strokeWidth={1}
            />
          );
        })}

        {Array.from({ length: 7 }).map((_, idx) => {
          const xPos = ((idx + 1) * boxWidth) / 8;
          return (
            <Line
              key={`v-${idx}`}
              x1={xPos}
              y1={0}
              x2={xPos}
              y2={height}
              stroke={isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.05)'}
              strokeWidth={1}
            />
          );
        })}

        {routePathD ? (
          <Path
            d={routePathD}
            stroke="#34D399"
            strokeWidth={2.8}
            strokeDasharray="6 5"
            fill="none"
          />
        ) : null}
      </Svg>

      {/* Route Stop Numbered Dots */}
      {routeStops?.map((stop, idx) => {
        const pt = project(stop.longitude, stop.latitude);
        return (
          <View
            key={stop.id}
            style={{
              position: 'absolute',
              left: pt.x - 13,
              top: pt.y - 13,
              width: 26,
              height: 26,
              borderRadius: 999,
              backgroundColor: '#10B981',
              borderWidth: 2,
              borderColor: '#051B12',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 15,
            }}
          >
            <ZText weight="extrabold" style={{ fontSize: 11, color: '#03150E' }}>
              {idx + 1}
            </ZText>
          </View>
        );
      })}

      {/* Saved Places Pins */}
      {places.map((place) => {
        const pt = project(place.longitude, place.latitude);
        if (!pt.inView) return null;
        const selected = selectedPlaceId === place.id;
        const pinColor = CATEGORY_COLOR[place.category];

        return (
          <Pressable
            key={place.id}
            onPress={() => onSelectPlace?.(place.id)}
            style={{
              position: 'absolute',
              left: pt.x - 17,
              top: pt.y - 17,
              zIndex: selected ? 40 : 20,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: selected ? 36 : 30,
                height: selected ? 36 : 30,
                borderRadius: 999,
                backgroundColor: pinColor,
                borderWidth: selected ? 3 : 2,
                borderColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: pinColor,
                shadowOpacity: selected ? 0.85 : 0.45,
                shadowRadius: selected ? 10 : 5,
              }}
            >
              {renderCategoryGlyph(place.category, selected ? 15 : 13, '#FFFFFF')}
            </View>
            {selected ? (
              <View className="mt-1 rounded-full bg-surface/95 border border-border px-2 py-0.5">
                <ZText weight="bold" className="text-[10px] text-foreground" numberOfLines={1}>
                  {place.title}
                </ZText>
              </View>
            ) : null}
          </Pressable>
        );
      })}

      {/* Live Friends Avatar Markers */}
      {friends.map((friend) => {
        const pt = project(friend.longitude, friend.latitude);
        if (!pt.inView) return null;

        return (
          <Pressable
            key={friend.userId}
            onPress={() => onSelectFriend?.(friend.userId)}
            style={{
              position: 'absolute',
              left: pt.x - 18,
              top: pt.y - 18,
              zIndex: 45,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                padding: 2,
                borderRadius: 999,
                backgroundColor: 'rgba(16, 185, 129, 0.28)',
              }}
            >
              <MemberAvatarCircle
                member={friend.member}
                size={30}
                ringColor="#10B981"
              />
            </View>
            <View className="mt-0.5 rounded-full bg-[#091512]/90 border border-emerald-400/35 px-1.5 py-0.5">
              <ZText weight="bold" style={{ fontSize: 9, color: '#6EE7B7' }}>
                {friend.member.firstName}
              </ZText>
            </View>
          </Pressable>
        );
      })}

      {/* Bottom Attribution + Zoom Controls */}
      <View
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          right: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 50,
        }}
        pointerEvents="box-none"
      >
        <View className="flex-row items-center gap-1 rounded-full bg-surface/90 border border-border px-2.5 py-1">
          <MapPin size={11} color="#10B981" />
          <ZText weight="semibold" className="text-[10px] text-foreground">
            OpenFreeMap · Çevrimdışı Vektör
          </ZText>
        </View>

        <View className="flex-row gap-1">
          <Pressable
            onPress={() => setLocalZoomOffset((z) => Math.min(3, z + 0.6))}
            className="h-7 w-7 rounded-full bg-surface/90 border border-border items-center justify-center"
          >
            <Plus size={13} color="#F8FAFC" />
          </Pressable>
          <Pressable
            onPress={() => setLocalZoomOffset((z) => Math.max(-3, z - 0.6))}
            className="h-7 w-7 rounded-full bg-surface/90 border border-border items-center justify-center"
          >
            <Minus size={13} color="#F8FAFC" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
