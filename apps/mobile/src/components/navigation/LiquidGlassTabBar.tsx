import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import { Home, MapPin, Plus, User, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerMediumHaptic } from '@/lib/haptics';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const VISIBLE_TAB_NAMES = new Set(['index', 'explore', 'groups', 'profile']);

const TAB_META: Record<
  string,
  {
    label: string;
    renderIcon: (color: string) => React.ReactNode;
  }
> = {
  index: {
    label: 'Ana Sayfa',
    renderIcon: (color) => <Home size={18} color={color} strokeWidth={2.2} />,
  },
  explore: {
    label: 'Keşfet',
    renderIcon: (color) => <MapPin size={18} color={color} strokeWidth={2.2} />,
  },
  groups: {
    label: 'Gruplar',
    renderIcon: (color) => <Users size={18} color={color} strokeWidth={2.2} />,
  },
  profile: {
    label: 'Profil',
    renderIcon: (color) => <User size={18} color={color} strokeWidth={2.2} />,
  },
};

export function LiquidGlassTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const insets = useSafeAreaInsets();
  const { activeSheet, openSheet } = useDemoWorkspaceStore();

  const [tabLayouts, setTabLayouts] = useState<
    Record<string, { x: number; width: number }>
  >({});

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);
  const indicatorVisible = useSharedValue(0);
  const orbRotateDeg = useSharedValue(0);

  const routes = state.routes;
  const focusedRoute = routes[state.index];
  const isVisibleTab = Boolean(focusedRoute && VISIBLE_TAB_NAMES.has(focusedRoute.name));
  const focusedLayout = focusedRoute ? tabLayouts[focusedRoute.name] : undefined;
  const isQuickSheetOpen = activeSheet?.type === 'quick-actions';

  useEffect(() => {
    if (focusedLayout && focusedLayout.width > 0 && isVisibleTab) {
      indicatorX.value = withSpring(focusedLayout.x, {
        damping: 20,
        stiffness: 250,
        mass: 0.75,
      });
      indicatorW.value = withSpring(focusedLayout.width, {
        damping: 20,
        stiffness: 250,
        mass: 0.75,
      });
      indicatorVisible.value = 1;
    } else {
      indicatorVisible.value = 0;
    }
  }, [focusedLayout, indicatorVisible, indicatorW, indicatorX, isVisibleTab]);

  useEffect(() => {
    orbRotateDeg.value = withSpring(isQuickSheetOpen ? 45 : 0, {
      damping: 16,
      stiffness: 260,
    });
  }, [isQuickSheetOpen, orbRotateDeg]);

  const pillAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorW.value,
    opacity: indicatorVisible.value,
  }));

  const orbIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbRotateDeg.value}deg` }],
  }));

  const visibleEntries = routes
    .map((route, originalIdx) => ({ route, originalIdx }))
    .filter((item) => VISIBLE_TAB_NAMES.has(item.route.name));

  const leftEntries = visibleEntries.slice(0, 2);
  const rightEntries = visibleEntries.slice(2, 4);

  const renderTab = (route: (typeof routes)[number], routeIndex: number) => {
    const isFocused = state.index === routeIndex;
    const hasMeasuredPill = Boolean(focusedLayout && focusedLayout.width > 0);
    const meta = TAB_META[route.name] ?? {
      label: route.name,
      renderIcon: (color: string) => <Home size={18} color={color} />,
    };

    const activeColor = isLight ? '#047857' : '#34D399';
    const inactiveColor = isLight ? '#334155' : '#CBD5E1';
    const iconColor = isFocused ? activeColor : inactiveColor;

    return (
      <Pressable
        key={route.key}
        onLayout={(e) => {
          const { x, width } = e.nativeEvent.layout;
          setTabLayouts((prev) => {
            const cur = prev[route.name];
            if (cur && Math.abs(cur.x - x) < 0.5 && Math.abs(cur.width - width) < 0.5) {
              return prev;
            }
            return { ...prev, [route.name]: { x, width } };
          });
        }}
        onPress={() => {
          triggerLightHaptic();
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }}
        style={{
          flex: 1,
          zIndex: 2,
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 7,
          borderRadius: 999,
          borderWidth: !hasMeasuredPill && isFocused ? 1 : 0,
          borderColor:
            !hasMeasuredPill && isFocused
              ? isLight
                ? 'rgba(5, 150, 105, 0.22)'
                : 'rgba(16, 185, 129, 0.28)'
              : 'transparent',
          backgroundColor:
            !hasMeasuredPill && isFocused
              ? isLight
                ? 'rgba(5, 150, 105, 0.12)'
                : 'rgba(16, 185, 129, 0.14)'
              : 'transparent',
          gap: 2,
        }}
      >
        {meta.renderIcon(iconColor)}
        <ZText
          weight={isFocused ? 'bold' : 'medium'}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontSize: 10,
            color: iconColor,
          }}
        >
          {meta.label}
        </ZText>
      </Pressable>
    );
  };

  const webGlassStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(28px) saturate(180%)',
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
          backgroundColor: isLight
            ? 'rgba(255, 255, 255, 0.90)'
            : 'rgba(10, 14, 20, 0.86)',
        } as ViewStyle)
      : {};

  const dockContent = (
    <View style={{ position: 'relative' }}>
      <LinearGradient
        colors={
          isLight
            ? ['rgba(255,255,255,0.65)', 'rgba(255,255,255,0.0)']
            : ['rgba(16,185,129,0.10)', 'rgba(255,255,255,0.0)']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 22,
        }}
        pointerEvents="none"
      />
      <View
        className="flex-row items-center px-2 py-1.5 gap-1"
        style={{ position: 'relative' }}
      >
        {/* Spring-gliding Liquid Glass emerald capsule */}
        <Animated.View
          pointerEvents="none"
          style={[
            pillAnimStyle,
            {
              position: 'absolute',
              top: 6,
              bottom: 6,
              left: 0,
              zIndex: 1,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: isLight
                ? 'rgba(5, 150, 105, 0.34)'
                : 'rgba(52, 211, 153, 0.34)',
              backgroundColor: isLight
                ? 'rgba(16, 185, 129, 0.16)'
                : 'rgba(16, 185, 129, 0.18)',
            },
          ]}
        />

        {leftEntries.map((item) => renderTab(item.route, item.originalIdx))}

        {/* Center Sculpted Emerald Action Orb */}
        <SpringPressable
          scaleTo={0.92}
          haptic={false}
          accessibilityLabel="Hızlı İşlemler"
          onPress={() => {
            triggerMediumHaptic();
            openSheet({ type: 'quick-actions' });
          }}
          className="mx-1 rounded-full overflow-hidden"
          style={{
            zIndex: 3,
            borderWidth: 1,
            borderColor: 'rgba(52, 211, 153, 0.65)',
            shadowColor: '#10B981',
            shadowOpacity: 0.45,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <LinearGradient
            colors={['#34D399', '#10B981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Animated.View style={orbIconStyle}>
              <Plus size={22} color="#02140D" strokeWidth={2.7} />
            </Animated.View>
          </LinearGradient>
        </SpringPressable>

        {rightEntries.map((item) => renderTab(item.route, item.originalIdx))}
      </View>
    </View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: Math.max(insets.bottom, 14),
      }}
      className="px-3.5 pt-2"
    >
      {/* Bottom feather scrim so photos scrolling behind the dock softly fade out */}
      <LinearGradient
        colors={
          isLight
            ? ['rgba(244, 246, 249, 0)', 'rgba(244, 246, 249, 0.82)']
            : ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.80)']
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 98,
        }}
      />

      <View
        style={[
          {
            borderRadius: 999,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: isLight
              ? 'rgba(15, 23, 42, 0.12)'
              : 'rgba(255, 255, 255, 0.16)',
            shadowColor: '#000000',
            shadowOpacity: isLight ? 0.12 : 0.42,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
            elevation: 12,
          },
          webGlassStyle,
        ]}
      >
        {Platform.OS === 'web' ? (
          dockContent
        ) : (
          <BlurView
            intensity={90}
            tint={isLight ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'}
            style={{ width: '100%' }}
          >
            <View
              style={{
                backgroundColor: isLight
                  ? 'rgba(255, 255, 255, 0.82)'
                  : 'rgba(10, 14, 20, 0.82)',
              }}
            >
              {dockContent}
            </View>
          </BlurView>
        )}
      </View>
    </View>
  );
}
