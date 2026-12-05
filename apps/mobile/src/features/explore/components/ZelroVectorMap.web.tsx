import { SkeletonGroup, Spinner } from 'heroui-native';
import { Maximize2, Minus, Plus, Scan, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { LivePulseDot } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';
import {
  CATEGORY_COLOR,
  CATEGORY_SVG_PATH,
  MAP_STYLE_URLS,
  filterVisiblePlacesForRoute,
} from './map-constants';
import { ZelroVectorMapCanvas, renderCategoryGlyph } from './map-shared';
import type { MapStyleMode, ZelroVectorMapProps } from './ZelroVectorMap.types';

export { CATEGORY_COLOR, renderCategoryGlyph };

interface MapLibreMapInstance {
  flyTo: (opts: Record<string, unknown>) => void;
  easeTo: (opts: Record<string, unknown>) => void;
  fitBounds: (bounds: [[number, number], [number, number]], opts?: Record<string, unknown>) => void;
  zoomIn: (opts?: Record<string, unknown>) => void;
  zoomOut: (opts?: Record<string, unknown>) => void;
  resize: () => void;
  setStyle: (styleUrl: string) => void;
  on: (event: string, cb: (ev?: { id?: string }) => void) => void;
  hasImage: (id: string) => boolean;
  addImage: (id: string, img: { width: number; height: number; data: Uint8Array }) => void;
  getStyle: () => {
    sources?: Record<string, unknown>;
    layers?: Array<{ id: string; type?: string }>;
  } | undefined;
  getLayer: (id: string) => unknown;
  setPaintProperty: (layerId: string, prop: string, val: unknown) => void;
  getSource: (id: string) => { setData: (data: unknown) => void } | undefined;
  addSource: (id: string, source: unknown) => void;
  addLayer: (layer: unknown, beforeId?: string) => void;
  remove: () => void;
}

interface MapLibreRuntime {
  Map: new (options: Record<string, unknown>) => MapLibreMapInstance;
  Marker: new (options: { element: HTMLElement; anchor?: string }) => {
    setLngLat: (lngLat: [number, number]) => unknown;
    addTo: (map: unknown) => unknown;
    remove: () => void;
  };
}

let mapLibreLoadPromise: Promise<MapLibreRuntime> | null = null;

function loadMapLibreFromCdn(): Promise<MapLibreRuntime> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('No DOM'));
  }
  const win = window as unknown as { maplibregl?: MapLibreRuntime };
  if (win.maplibregl) {
    return Promise.resolve(win.maplibregl);
  }
  if (mapLibreLoadPromise) return mapLibreLoadPromise;

  mapLibreLoadPromise = new Promise<MapLibreRuntime>((resolve, reject) => {
    if (!document.getElementById('zelro-maplibre-css')) {
      const link = document.createElement('link');
      link.id = 'zelro-maplibre-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.css';
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.js';
    script.async = true;
    script.onload = () => {
      if (win.maplibregl) resolve(win.maplibregl);
      else reject(new Error('maplibregl global missing'));
    };
    script.onerror = () => reject(new Error('Failed to load MapLibre GL JS'));
    document.head.appendChild(script);
  });

  return mapLibreLoadPromise;
}

const STYLE_LABELS: Array<{ key: MapStyleMode; label: string }> = [
  { key: 'dark', label: 'Gece' },
  { key: 'liberty', label: 'Şehir' },
  { key: 'positron', label: 'Minimal' },
];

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
  const [mapStyleMode, setMapStyleMode] = useState<MapStyleMode>(
    defaultMapStyle ?? (isLight ? 'liberty' : 'dark'),
  );
  const [is3D, setIs3D] = useState(false);

  const [centerLng, centerLat] = center;
  const styleUrl = MAP_STYLE_URLS[mapStyleMode];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMapInstance | null>(null);
  const markersRef = useRef<Array<{ remove: () => void }>>([]);
  const prevCameraRef = useRef<{ lng: number; lat: number; zoom: number } | null>(null);
  const routeStopsRef = useRef(routeStops);
  const styleModeRef = useRef(mapStyleMode);

  routeStopsRef.current = routeStops;
  styleModeRef.current = mapStyleMode;

  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    if (!defaultMapStyle) {
      setMapStyleMode(isLight ? 'liberty' : 'dark');
    }
  }, [isLight, defaultMapStyle]);

  const applyMapEnhancements = useCallback((map: MapLibreMapInstance) => {
    const mode = styleModeRef.current;

    // Enhance OpenFreeMap dark water/ocean tone for clear coastal contrast
    try {
      const style = map.getStyle();
      const layers = style?.layers ?? [];

      if (mode === 'dark') {
        for (const layer of layers) {
          if (layer.type === 'fill' && layer.id.toLowerCase().includes('water')) {
            map.setPaintProperty(layer.id, 'fill-color', '#0B2338');
          }
        }
      }

      // Inject 3D buildings fill-extrusion when vector source supports buildings
      const hasOpenMapTiles = Boolean(style?.sources && 'openmaptiles' in style.sources);
      if (hasOpenMapTiles && !map.getLayer('zelro-3d-buildings')) {
        const firstSymbol = layers.find((l) => l.type === 'symbol')?.id;
        map.addLayer(
          {
            id: 'zelro-3d-buildings',
            source: 'openmaptiles',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 13.5,
            paint: {
              'fill-extrusion-color': mode === 'dark' ? '#1E293B' : '#CBD5E1',
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                13.5,
                0,
                14.5,
                ['coalesce', ['get', 'render_height'], 12],
              ],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.72,
            },
          },
          firstSymbol,
        );
      }
    } catch {
      // Safe no-op if external style JSON uses different source IDs
    }

    // Re-sync glowing dual-layer trip route GeoJSON
    const stops = routeStopsRef.current;
    if (!stops || stops.length < 2) return;

    const geojson = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: stops.map((s) => [s.longitude, s.latitude]),
      },
    };

    try {
      const existing = map.getSource('zelro-route');
      if (existing) {
        existing.setData(geojson);
        return;
      }
      map.addSource('zelro-route', { type: 'geojson', data: geojson });
      map.addLayer({
        id: 'zelro-route-glow',
        type: 'line',
        source: 'zelro-route',
        paint: {
          'line-color': '#10B981',
          'line-width': 8,
          'line-opacity': 0.25,
        },
      });
      map.addLayer({
        id: 'zelro-route-line',
        type: 'line',
        source: 'zelro-route',
        paint: {
          'line-color': '#34D399',
          'line-width': 3.5,
          'line-dasharray': [2, 1.4],
        },
      });
    } catch {
      // Style may still be finalizing
    }
  }, []);

  const fitMapToContent = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const points: Array<[number, number]> = [];
    for (const stop of routeStops ?? []) {
      points.push([stop.longitude, stop.latitude]);
    }
    if (!routeStops || routeStops.length === 0) {
      for (const p of places) points.push([p.longitude, p.latitude]);
      for (const m of memoryPins) points.push([m.longitude, m.latitude]);
      for (const f of friends) points.push([f.longitude, f.latitude]);
    }
    if (points.length === 0) return;
    if (points.length === 1) {
      map.flyTo({ center: points[0], zoom: 13.5, duration: 600 });
      return;
    }

    let minLng = points[0]![0];
    let maxLng = points[0]![0];
    let minLat = points[0]![1];
    let maxLat = points[0]![1];
    for (const [lng, lat] of points) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: 52, maxZoom: 13.4, duration: 650 },
    );
  }, [friends, memoryPins, places, routeStops]);

  // Mount real MapLibre GL JS + OpenFreeMap vector tiles
  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;

    loadMapLibreFromCdn()
      .then((ml) => {
        if (!active || !containerRef.current) return;
        const map = new ml.Map({
          container: containerRef.current,
          style: styleUrl,
          center: [centerLng, centerLat],
          zoom,
          antialias: true,
          attributionControl: false,
        });

        // Prevent missing optional OpenFreeMap sprite warnings (e.g. wood-pattern)
        map.on('styleimagemissing', (ev) => {
          const id = ev?.id;
          if (id && !map.hasImage(id)) {
            map.addImage(id, {
              width: 1,
              height: 1,
              data: new Uint8Array([0, 0, 0, 0]),
            });
          }
        });

        map.on('style.load', () => {
          applyMapEnhancements(map);
        });

        map.on('load', () => {
          applyMapEnhancements(map);
          if (routeStopsRef.current && routeStopsRef.current.length >= 2) {
            fitMapToContent();
          }
        });

        prevCameraRef.current = { lng: centerLng, lat: centerLat, zoom };
        mapRef.current = map;
        setStatus('ready');

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            map.resize();
          });
          resizeObserver.observe(containerRef.current);
        }
      })
      .catch(() => {
        if (active) setStatus('fallback');
      });

    return () => {
      active = false;
      resizeObserver?.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Intentionally initialize once and drive updates via effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between Gece / Şehir / Minimal vector styles smoothly
  useEffect(() => {
    if (status === 'ready' && mapRef.current) {
      mapRef.current.setStyle(styleUrl);
    }
  }, [styleUrl, status]);

  // Smooth camera transition ONLY when coordinates/zoom actually change (avoids pan fighting!)
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || !map) return;

    const prev = prevCameraRef.current;
    if (
      prev &&
      Math.abs(prev.lng - centerLng) < 1e-6 &&
      Math.abs(prev.lat - centerLat) < 1e-6 &&
      Math.abs(prev.zoom - zoom) < 1e-4
    ) {
      return;
    }

    prevCameraRef.current = { lng: centerLng, lat: centerLat, zoom };
    map.flyTo({
      center: [centerLng, centerLat],
      zoom,
      duration: 680,
    });
  }, [centerLng, centerLat, zoom, status]);

  // 3D pitch & bearing camera tilt
  useEffect(() => {
    if (status === 'ready' && mapRef.current) {
      mapRef.current.easeTo({
        pitch: is3D ? 48 : 0,
        bearing: is3D ? -14 : 0,
        duration: 500,
      });
    }
  }, [is3D, status]);

  // Re-sync route GeoJSON & auto-frame when routeStops changes
  useEffect(() => {
    const map = mapRef.current;
    if (status !== 'ready' || !map) return;
    applyMapEnhancements(map);
    if (routeStops && routeStops.length >= 2) {
      fitMapToContent();
    }
  }, [routeStops, status, applyMapEnhancements, fitMapToContent]);

  const dedupedPlaces = useMemo(
    () => filterVisiblePlacesForRoute(places, routeStops),
    [places, routeStops],
  );

  // Render deduplicated Place SVG Pins, Route Numbered Markers, & Portrait Friend Pins
  useEffect(() => {
    const win = window as unknown as { maplibregl?: MapLibreRuntime };
    const ml = win.maplibregl;
    const map = mapRef.current;
    if (status !== 'ready' || !ml || !map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // 1. Saved Places circular category icon pins + floating label for selected
    for (const place of dedupedPlaces) {
      const selected = selectedPlaceId === place.id;
      const color = CATEGORY_COLOR[place.category];

      const wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        background: transparent;
        border: none;
        padding: 0;
        cursor: pointer;
        z-index: ${selected ? 40 : 12};
      `;

      const circle = document.createElement('div');
      circle.style.cssText = `
        width: ${selected ? 40 : 32}px;
        height: ${selected ? 40 : 32}px;
        border-radius: 999px;
        background: ${color};
        border: ${selected ? '2.5px' : '2px'} solid #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 16px rgba(0,0,0,0.48), 0 0 0 ${selected ? 4 : 0}px ${color}44;
        transition: transform 180ms ease;
      `;

      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('width', selected ? '17' : '14');
      svg.setAttribute('height', selected ? '17' : '14');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', '#FFFFFF');
      svg.setAttribute('stroke-width', '2.2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      const pathEl = document.createElementNS(svgNS, 'path');
      pathEl.setAttribute('d', CATEGORY_SVG_PATH[place.category]);
      svg.appendChild(pathEl);
      circle.appendChild(svg);
      wrap.appendChild(circle);

      if (selected) {
        const pill = document.createElement('span');
        pill.style.cssText = `
          padding: 3px 8px;
          border-radius: 999px;
          background: rgba(12, 14, 20, 0.92);
          border: 1px solid rgba(255,255,255,0.18);
          color: #FFFFFF;
          font-family: PlusJakartaSans_700Bold, system-ui, sans-serif;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          box-shadow: 0 4px 12px rgba(0,0,0,0.4);
        `;
        pill.textContent = place.title;
        wrap.appendChild(pill);
      }

      wrap.onclick = (e) => {
        e.stopPropagation();
        onSelectPlace?.(place.id);
      };

      const marker = new ml.Marker({ element: wrap, anchor: 'center' });
      marker.setLngLat([place.longitude, place.latitude]);
      marker.addTo(map);
      markersRef.current.push(marker);
    }

    // 2. Numbered Trip Route Stops (non-overlapping with places!)
    if (routeStops) {
      routeStops.forEach((stop, idx) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = `
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
        `;

        const dot = document.createElement('div');
        dot.style.cssText = `
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background: #10B981;
          border: 2.5px solid #FFFFFF;
          color: #03150E;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 800;
          box-shadow: 0 3px 12px rgba(16,185,129,0.55);
        `;
        dot.textContent = `${idx + 1}`;
        wrap.appendChild(dot);

        const caption = document.createElement('span');
        caption.style.cssText = `
          padding: 2px 7px;
          border-radius: 999px;
          background: rgba(12, 14, 20, 0.88);
          border: 1px solid rgba(52, 211, 153, 0.35);
          color: #F8FAFC;
          font-family: PlusJakartaSans_600SemiBold, system-ui, sans-serif;
          font-size: 9px;
          font-weight: 600;
          white-space: nowrap;
        `;
        caption.textContent = stop.title.length > 16 ? `${stop.title.slice(0, 15)}…` : stop.title;
        wrap.appendChild(caption);

        const marker = new ml.Marker({ element: wrap, anchor: 'center' });
        marker.setLngLat([stop.longitude, stop.latitude]);
        marker.addTo(map);
        markersRef.current.push(marker);
      });
    }

    // 3. Zenly-style Live Friends Markers with Portrait Photos
    for (const friend of friends) {
      const wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        background: transparent;
        border: none;
        cursor: pointer;
        padding: 0;
        z-index: 45;
      `;

      const circle = document.createElement('div');
      circle.style.cssText = `
        width: 38px;
        height: 38px;
        border-radius: 999px;
        border: 2.5px solid #34D399;
        background: linear-gradient(135deg, ${friend.member.avatarColors[0]}, ${friend.member.avatarColors[1]});
        color: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        font-size: 12px;
        font-weight: 800;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.25), 0 6px 14px rgba(0,0,0,0.5);
      `;

      if (friend.member.avatarUrl) {
        const img = document.createElement('img');
        img.src = friend.member.avatarUrl;
        img.alt = friend.member.firstName;
        img.style.cssText = 'width: 100%; height: 100%; object-fit: cover;';
        img.onerror = () => {
          img.remove();
          circle.textContent = `${friend.member.firstName[0] ?? ''}${friend.member.lastName[0] ?? ''}`;
        };
        circle.appendChild(img);
      } else {
        circle.textContent = `${friend.member.firstName[0] ?? ''}${friend.member.lastName[0] ?? ''}`;
      }

      const tag = document.createElement('span');
      tag.style.cssText = `
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(9, 21, 18, 0.92);
        border: 1px solid rgba(52, 211, 153, 0.45);
        color: #6EE7B7;
        font-family: PlusJakartaSans_700Bold, system-ui, sans-serif;
        font-size: 10px;
        font-weight: 700;
        white-space: nowrap;
      `;
      tag.textContent = friend.activityLabel
        ? `${friend.member.firstName} · ${friend.activityLabel}`
        : friend.member.firstName;

      wrap.appendChild(circle);
      wrap.appendChild(tag);
      wrap.onclick = (e) => {
        e.stopPropagation();
        onSelectFriend?.(friend.userId);
      };

      const marker = new ml.Marker({ element: wrap, anchor: 'center' });
      marker.setLngLat([friend.longitude, friend.latitude]);
      marker.addTo(map);
      markersRef.current.push(marker);
    }

    // 4. flyve.kr style framed photo memory pins with top-right count badge
    for (const mPin of memoryPins) {
      const wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.setAttribute('data-memory-pin', mPin.id);
      wrap.style.cssText = `
        position: relative;
        width: 50px;
        height: 50px;
        border-radius: 14px;
        border: 2.5px solid #FFFFFF;
        background: #0F172A;
        padding: 0;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
        z-index: 48;
      `;

      const img = document.createElement('img');
      img.src = mPin.photoUrl;
      img.alt = mPin.title;
      img.style.cssText = `
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 11px;
        display: block;
      `;
      wrap.appendChild(img);

      const badge = document.createElement('span');
      badge.style.cssText = `
        position: absolute;
        top: -7px;
        right: -7px;
        min-width: 20px;
        height: 20px;
        padding: 0 5px;
        border-radius: 999px;
        background: ${mPin.count > 1 ? '#38BDF8' : '#10B981'};
        border: 2px solid #FFFFFF;
        color: #FFFFFF;
        font-family: PlusJakartaSans_800ExtraBold, system-ui, sans-serif;
        font-size: 10px;
        font-weight: 800;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.35);
      `;
      badge.textContent = mPin.count > 1 ? String(mPin.count) : '★';
      wrap.appendChild(badge);

      wrap.onclick = (e) => {
        e.stopPropagation();
        onSelectMemoryPin?.(mPin.id);
      };

      const marker = new ml.Marker({ element: wrap, anchor: 'center' });
      marker.setLngLat([mPin.longitude, mPin.latitude]);
      marker.addTo(map);
      markersRef.current.push(marker);
    }
  }, [
    dedupedPlaces,
    friends,
    memoryPins,
    routeStops,
    selectedPlaceId,
    status,
    onSelectPlace,
    onSelectFriend,
    onSelectMemoryPin,
  ]);

  if (status === 'fallback') {
    return <ZelroVectorMapCanvas {...props} />;
  }

  return (
    <View
      style={{ height, borderRadius: isFullscreen ? 0 : 24, overflow: 'hidden', position: 'relative' }}
      className={isFullscreen ? 'bg-surface' : 'border border-border-secondary bg-surface'}
    >
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%', minHeight: height }}
      />

      {status === 'loading' ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            padding: 16,
            justifyContent: 'space-between',
          }}
        >
          <SkeletonGroup
            isLoading
            variant="shimmer"
            animation={{
              shimmer: {
                duration: 1400,
                highlightColor: 'rgba(16, 185, 129, 0.22)',
              },
            }}
            className="flex-1 justify-between"
          >
            <View className="flex-row justify-between items-center">
              <SkeletonGroup.Item className="h-6 w-28 rounded-full" />
              <SkeletonGroup.Item className="h-6 w-20 rounded-full" />
            </View>
            <View className="items-center gap-2">
              <View className="flex-row items-center gap-2 rounded-full bg-surface/90 border border-border px-3.5 py-2">
                <Spinner size="sm" color="#10B981" />
                <ZText weight="semibold" className="text-xs text-foreground">
                  OpenFreeMap yükleniyor...
                </ZText>
              </View>
            </View>
            <View className="flex-row justify-between items-center">
              <SkeletonGroup.Item className="h-5 w-24 rounded-full" />
              <SkeletonGroup.Item className="h-5 w-16 rounded-full" />
            </View>
          </SkeletonGroup>
        </View>
      ) : null}

      {/* Top-Left Style Mode Pill Switcher: Gece | Şehir | Minimal */}
      <View
        style={{
          position: 'absolute',
          top: topInset + 10,
          left: 12,
          zIndex: 30,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 999,
          padding: 3,
          gap: 2,
          backgroundColor: 'rgba(12, 14, 20, 0.80)',
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.14)',
        }}
      >
        {STYLE_LABELS.map((opt) => {
          const active = mapStyleMode === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setMapStyleMode(opt.key)}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: active ? '#10B981' : 'transparent',
              }}
            >
              <ZText
                weight="bold"
                style={{
                  fontSize: 10,
                  color: active ? '#03150E' : '#E2E8F0',
                }}
              >
                {opt.label}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {/* Top-Right 3D Tilt + Fullscreen/Close Toggle */}
      <View
        style={{
          position: 'absolute',
          top: topInset + 10,
          right: 12,
          zIndex: 30,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Pressable
          accessibilityLabel="3D Harita Açısı"
          onPress={() => setIs3D((v) => !v)}
          style={{
            height: 32,
            paddingHorizontal: 11,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: is3D ? '#10B981' : 'rgba(12, 14, 20, 0.84)',
            borderWidth: 1,
            borderColor: is3D ? '#34D399' : 'rgba(255, 255, 255, 0.16)',
          }}
        >
          <ZText
            weight="extrabold"
            style={{ fontSize: 10, color: is3D ? '#03150E' : '#F8FAFC' }}
          >
            3D
          </ZText>
        </Pressable>

        {onToggleFullscreen ? (
          <Pressable
            accessibilityLabel={isFullscreen ? 'Tam Ekran Haritayı Kapat' : 'Tam Ekran Harita'}
            onPress={onToggleFullscreen}
            style={{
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

      {/* Bottom-Left Zoom +, -, Fit Bounds */}
      <View
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          zIndex: 30,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        }}
      >
        <Pressable
          accessibilityLabel="Haritayı Yakınlaştır"
          onPress={() => mapRef.current?.zoomIn({ duration: 280 })}
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(12, 14, 20, 0.80)',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.16)',
          }}
        >
          <Plus size={13} color="#F8FAFC" />
        </Pressable>
        <Pressable
          accessibilityLabel="Haritayı Uzaklaştır"
          onPress={() => mapRef.current?.zoomOut({ duration: 280 })}
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(12, 14, 20, 0.80)',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.16)',
          }}
        >
          <Minus size={13} color="#F8FAFC" />
        </Pressable>
        <Pressable
          accessibilityLabel="Pinlere Odaklan"
          onPress={fitMapToContent}
          style={{
            height: 28,
            paddingHorizontal: 9,
            borderRadius: 999,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: 'rgba(12, 14, 20, 0.80)',
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.16)',
          }}
        >
          <Scan size={11} color="#34D399" />
          <ZText weight="bold" style={{ fontSize: 10, color: '#F8FAFC' }}>
            Sığdır
          </ZText>
        </Pressable>
      </View>

      {/* Bottom-Right Live Attribution */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 10,
          right: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        }}
        className="rounded-full bg-surface/85 border border-border px-2.5 py-0.5"
      >
        {status === 'ready' ? <LivePulseDot size={5} color="#10B981" /> : null}
        <ZText weight="semibold" style={{ fontSize: 9 }} className="text-muted">
          OpenFreeMap · MapLibre
        </ZText>
      </View>
    </View>
  );
}
