import { SkeletonGroup, Spinner } from 'heroui-native';
import { Maximize2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useUniwind } from 'uniwind';
import { ZText } from '@/components/ui/ZText';
import { CATEGORY_COLOR, MAP_STYLE_URLS } from './map-constants';
import { ZelroVectorMapCanvas, renderCategoryGlyph } from './map-shared';
import { buildZelroMapHtml } from './map-webview-html';
import type { ZelroVectorMapProps } from './ZelroVectorMap.types';

export { CATEGORY_COLOR, renderCategoryGlyph };

/**
 * Interactive MapLibre GL JS + OpenFreeMap vector map for Expo Go & iOS/Android
 * using WebView + bidirectional native bridge, with offline SVG canvas fallback.
 */
export function ZelroVectorMap(props: ZelroVectorMapProps) {
  const {
    places,
    friends,
    routeStops,
    memoryPins = [],
    selectedPlaceId,
    center,
    zoom = 12,
    height = 300,
    isFullscreen = false,
    topInset = 0,
    defaultMapStyle,
    onToggleFullscreen,
    onSelectPlace,
    onSelectFriend,
    onSelectMemoryPin,
  } = props;

  const { theme } = useUniwind();
  const isLight = theme === 'light';
  const webViewRef = useRef<WebView<object>>(null);
  const [webLoaded, setWebLoaded] = useState(false);
  const [useOfflineFallback, setUseOfflineFallback] = useState(false);

  const initialStyle =
    MAP_STYLE_URLS[defaultMapStyle ?? (isLight ? 'liberty' : 'dark')];

  const html = useMemo(
    () => buildZelroMapHtml(initialStyle, center, zoom, topInset),
    // Initialize HTML once and sync all updates via injectJavaScript
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const syncPayload = useMemo(
    () => ({
      places: places.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        latitude: p.latitude,
        longitude: p.longitude,
      })),
      friends: friends.map((f) => ({
        userId: f.userId,
        latitude: f.latitude,
        longitude: f.longitude,
        avatarUrl: f.member.avatarUrl,
        avatarColors: f.member.avatarColors,
        initials: `${f.member.firstName[0] ?? ''}${f.member.lastName[0] ?? ''}`.toUpperCase(),
        label: f.activityLabel
          ? `${f.member.firstName} · ${f.activityLabel}`
          : f.member.firstName,
      })),
      routeStops: routeStops?.map((s) => ({
        id: s.id,
        title: s.title,
        latitude: s.latitude,
        longitude: s.longitude,
      })),
      memoryPins: memoryPins.map((m) => ({
        id: m.id,
        latitude: m.latitude,
        longitude: m.longitude,
        photoUrl: m.photoUrl,
        count: m.count,
        title: m.title,
      })),
      selectedPlaceId: selectedPlaceId ?? null,
      center: [center[0], center[1]],
      zoom,
    }),
    [places, friends, routeStops, memoryPins, selectedPlaceId, center, zoom],
  );

  const pushStateToWebView = () => {
    if (!webLoaded || !webViewRef.current) return;
    const serialized = JSON.stringify(syncPayload);
    webViewRef.current.injectJavaScript(
      `window.__zelroSync && window.__zelroSync(${serialized}); true;`,
    );
  };

  useEffect(() => {
    pushStateToWebView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncPayload, webLoaded]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        id?: string;
      };
      if (msg.type === 'ready') {
        setWebLoaded(true);
      } else if (msg.type === 'selectPlace' && msg.id) {
        onSelectPlace?.(msg.id);
      } else if (msg.type === 'selectFriend' && msg.id) {
        onSelectFriend?.(msg.id);
      } else if (msg.type === 'selectMemoryPin' && msg.id) {
        onSelectMemoryPin?.(msg.id);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  if (useOfflineFallback) {
    return <ZelroVectorMapCanvas {...props} />;
  }

  return (
    <View
      style={{
        height,
        borderRadius: isFullscreen ? 0 : 24,
        overflow: 'hidden',
        position: 'relative',
      }}
      className={isFullscreen ? 'bg-surface' : 'border border-border-secondary bg-surface'}
    >
      <WebView<object>
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={{ flex: 1, backgroundColor: '#0B1218' }}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
        onLoadEnd={() => {
          setWebLoaded(true);
          pushStateToWebView();
        }}
        onError={() => setUseOfflineFallback(true)}
        onMessage={handleMessage}
      />

      {!webLoaded ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            padding: 16,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <SkeletonGroup isLoading variant="shimmer" className="items-center gap-2">
            <View className="flex-row items-center gap-2 rounded-full bg-surface/90 border border-border px-3.5 py-2">
              <Spinner size="sm" color="#10B981" />
              <ZText weight="semibold" className="text-xs text-foreground">
                OpenFreeMap yükleniyor...
              </ZText>
            </View>
          </SkeletonGroup>
        </View>
      ) : null}

      {onToggleFullscreen ? (
        <Pressable
          accessibilityLabel={isFullscreen ? 'Tam Ekran Haritayı Kapat' : 'Tam Ekran Harita'}
          onPress={onToggleFullscreen}
          style={{
            position: 'absolute',
            top: topInset + 10,
            right: 54,
            zIndex: 40,
            width: 32,
            height: 32,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(12, 14, 20, 0.88)',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.18)',
          }}
        >
          {isFullscreen ? (
            <X size={14} color="#F8FAFC" />
          ) : (
            <Maximize2 size={13} color="#F8FAFC" />
          )}
        </Pressable>
      ) : null}
    </View>
  );
}
