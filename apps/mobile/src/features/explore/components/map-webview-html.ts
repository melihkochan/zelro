import {
  CATEGORY_COLOR,
  CATEGORY_SVG_PATH,
  MAP_STYLE_URLS,
} from './map-constants';

/**
 * Generates a self-contained MapLibre GL JS + OpenFreeMap HTML runtime
 * for Expo Go (`react-native-webview`) on iOS & Android without requiring native C++ builds.
 */
export function buildZelroMapHtml(
  initialStyleUrl: string,
  initialCenter: readonly [number, number],
  initialZoom: number,
  topInset = 0,
) {
  const categoryColorsJson = JSON.stringify(CATEGORY_COLOR);
  const categoryPathsJson = JSON.stringify(CATEGORY_SVG_PATH);
  const styleUrlsJson = JSON.stringify(MAP_STYLE_URLS);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #0B1218; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif; }
    .hud-top-left { position: absolute; top: ${topInset + 10}px; left: 12px; z-index: 30; display: flex; gap: 2px; padding: 3px; border-radius: 999px; background: rgba(12,14,20,0.82); border: 1px solid rgba(255,255,255,0.16); }
    .hud-btn { border: none; background: transparent; color: #E2E8F0; font-size: 10px; font-weight: 700; padding: 4px 9px; border-radius: 999px; }
    .hud-btn.active { background: #10B981; color: #03150E; }
    .hud-top-right { position: absolute; top: ${topInset + 10}px; right: 12px; z-index: 30; display: flex; gap: 6px; }
    .hud-bottom-left { position: absolute; bottom: 10px; left: 10px; z-index: 30; display: flex; gap: 5px; }
    .hud-circle { height: 28px; min-width: 28px; padding: 0 8px; border-radius: 999px; background: rgba(12,14,20,0.82); border: 1px solid rgba(255,255,255,0.18); color: #F8FAFC; font-size: 11px; font-weight: 800; display: flex; align-items: center; justify-content: center; }
    .hud-circle.active { background: #10B981; color: #03150E; border-color: #34D399; }
    .hud-attr { position: absolute; bottom: 10px; right: 10px; z-index: 25; display: flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: rgba(12,14,20,0.82); border: 1px solid rgba(255,255,255,0.14); color: #94A3B8; font-size: 9px; font-weight: 600; pointer-events: none; }
    .pulse-dot { width: 6px; height: 6px; border-radius: 999px; background: #10B981; box-shadow: 0 0 0 3px rgba(16,185,129,0.28); }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="hud-top-left">
    <button type="button" class="hud-btn" data-style="dark" onclick="setMapMode('dark')">Gece</button>
    <button type="button" class="hud-btn" data-style="liberty" onclick="setMapMode('liberty')">Şehir</button>
    <button type="button" class="hud-btn" data-style="positron" onclick="setMapMode('positron')">Minimal</button>
  </div>
  <div class="hud-top-right">
    <button type="button" id="btn-3d" class="hud-circle" onclick="toggle3D()">3D</button>
  </div>
  <div class="hud-bottom-left">
    <button type="button" class="hud-circle" onclick="map && map.zoomIn({duration:260})">+</button>
    <button type="button" class="hud-circle" onclick="map && map.zoomOut({duration:260})">-</button>
    <button type="button" class="hud-circle" onclick="fitVisible()">Sığdır</button>
  </div>
  <div class="hud-attr"><span class="pulse-dot"></span>OpenFreeMap · MapLibre</div>

  <script>
    const CATEGORY_COLORS = ${categoryColorsJson};
    const CATEGORY_PATHS = ${categoryPathsJson};
    const STYLE_URLS = ${styleUrlsJson};

    let currentMode = ${JSON.stringify(
      initialStyleUrl.includes('liberty')
        ? 'liberty'
        : initialStyleUrl.includes('positron')
          ? 'positron'
          : 'dark',
    )};
    let is3D = false;
    let state = { places: [], friends: [], routeStops: [], memoryPins: [], selectedPlaceId: null };
    let markers = [];
    let prevCam = null;

    function postToNative(payload) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }

    function updateStyleButtons() {
      document.querySelectorAll('.hud-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.style === currentMode);
      });
    }
    updateStyleButtons();

    const map = new maplibregl.Map({
      container: 'map',
      style: ${JSON.stringify(initialStyleUrl)},
      center: [${initialCenter[0]}, ${initialCenter[1]}],
      zoom: ${initialZoom},
      antialias: true,
      attributionControl: false
    });

    map.on('styleimagemissing', (ev) => {
      if (ev && ev.id && !map.hasImage(ev.id)) {
        map.addImage(ev.id, { width: 1, height: 1, data: new Uint8Array([0,0,0,0]) });
      }
    });

    function enhanceStyleAndRoute() {
      try {
        const st = map.getStyle();
        const layers = (st && st.layers) || [];
        if (currentMode === 'dark') {
          for (const l of layers) {
            if (l.type === 'fill' && l.id.toLowerCase().includes('water')) {
              map.setPaintProperty(l.id, 'fill-color', '#0B2338');
            }
          }
        }
        if (st && st.sources && st.sources.openmaptiles && !map.getLayer('zelro-3d-buildings')) {
          const firstSym = layers.find((l) => l.type === 'symbol');
          map.addLayer({
            id: 'zelro-3d-buildings',
            source: 'openmaptiles',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 13.5,
            paint: {
              'fill-extrusion-color': currentMode === 'dark' ? '#1E293B' : '#CBD5E1',
              'fill-extrusion-height': ['interpolate',['linear'],['zoom'],13.5,0,14.5,['coalesce',['get','render_height'],12]],
              'fill-extrusion-base': ['coalesce',['get','render_min_height'],0],
              'fill-extrusion-opacity': 0.72
            }
          }, firstSym ? firstSym.id : undefined);
        }
      } catch (e) {}

      const stops = state.routeStops || [];
      if (stops.length < 2) return;
      const geojson = {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: stops.map((s) => [s.longitude, s.latitude]) }
      };
      try {
        const src = map.getSource('zelro-route');
        if (src) { src.setData(geojson); return; }
        map.addSource('zelro-route', { type: 'geojson', data: geojson });
        map.addLayer({ id: 'zelro-route-glow', type: 'line', source: 'zelro-route', paint: { 'line-color': '#10B981', 'line-width': 8, 'line-opacity': 0.25 } });
        map.addLayer({ id: 'zelro-route-line', type: 'line', source: 'zelro-route', paint: { 'line-color': '#34D399', 'line-width': 3.5, 'line-dasharray': [2, 1.4] } });
      } catch (e) {}
    }

    map.on('style.load', enhanceStyleAndRoute);
    map.on('load', () => {
      enhanceStyleAndRoute();
      postToNative({ type: 'ready' });
    });

    function setMapMode(mode) {
      if (!STYLE_URLS[mode]) return;
      currentMode = mode;
      updateStyleButtons();
      map.setStyle(STYLE_URLS[mode]);
    }

    function toggle3D() {
      is3D = !is3D;
      const btn = document.getElementById('btn-3d');
      if (btn) btn.classList.toggle('active', is3D);
      map.easeTo({ pitch: is3D ? 48 : 0, bearing: is3D ? -14 : 0, duration: 500 });
    }

    function fitVisible() {
      const pts = [];
      const stops = state.routeStops || [];
      stops.forEach((s) => pts.push([s.longitude, s.latitude]));
      if (stops.length === 0) {
        (state.places || []).forEach((p) => pts.push([p.longitude, p.latitude]));
        (state.memoryPins || []).forEach((m) => pts.push([m.longitude, m.latitude]));
        (state.friends || []).forEach((f) => pts.push([f.longitude, f.latitude]));
      }
      if (pts.length === 0) return;
      if (pts.length === 1) { map.flyTo({ center: pts[0], zoom: 13.5, duration: 600 }); return; }
      let minLng = pts[0][0], maxLng = pts[0][0], minLat = pts[0][1], maxLat = pts[0][1];
      pts.forEach(([lng, lat]) => {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      });
      map.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 48, maxZoom: 13.2, duration: 650 });
    }

    function renderMarkers() {
      markers.forEach((m) => m.remove());
      markers = [];

      const stops = state.routeStops || [];
      const visiblePlaces = stops.length === 0
        ? (state.places || [])
        : (state.places || []).filter((p) => !stops.some((s) => Math.abs(s.latitude - p.latitude) < 0.0025 && Math.abs(s.longitude - p.longitude) < 0.0025));

      visiblePlaces.forEach((place) => {
        const selected = state.selectedPlaceId === place.id;
        const color = CATEGORY_COLORS[place.category] || '#10B981';

        const wrap = document.createElement('button');
        wrap.type = 'button';
        wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;background:transparent;border:none;padding:0;cursor:pointer;';

        const circle = document.createElement('div');
        circle.style.cssText = 'width:' + (selected ? 40 : 32) + 'px;height:' + (selected ? 40 : 32) + 'px;border-radius:999px;background:' + color + ';border:' + (selected ? '2.5px' : '2px') + ' solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.48);';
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
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', CATEGORY_PATHS[place.category] || CATEGORY_PATHS.landmark);
        svg.appendChild(path);
        circle.appendChild(svg);
        wrap.appendChild(circle);

        if (selected) {
          const pill = document.createElement('span');
          pill.style.cssText = 'padding:3px 8px;border-radius:999px;background:rgba(12,14,20,0.92);border:1px solid rgba(255,255,255,0.2);color:#fff;font-size:10px;font-weight:700;white-space:nowrap;';
          pill.textContent = place.title;
          wrap.appendChild(pill);
        }

        wrap.onclick = () => postToNative({ type: 'selectPlace', id: place.id });
        const marker = new maplibregl.Marker({ element: wrap, anchor: 'center' });
        marker.setLngLat([place.longitude, place.latitude]).addTo(map);
        markers.push(marker);
      });

      stops.forEach((stop, idx) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px;';
        const dot = document.createElement('div');
        dot.style.cssText = 'width:28px;height:28px;border-radius:999px;background:#10B981;border:2.5px solid #fff;color:#03150E;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;box-shadow:0 3px 12px rgba(16,185,129,0.55);';
        dot.textContent = String(idx + 1);
        wrap.appendChild(dot);

        const cap = document.createElement('span');
        cap.style.cssText = 'padding:2px 7px;border-radius:999px;background:rgba(12,14,20,0.88);border:1px solid rgba(52,211,153,0.35);color:#F8FAFC;font-size:9px;font-weight:600;white-space:nowrap;';
        cap.textContent = stop.title.length > 16 ? stop.title.slice(0, 15) + '…' : stop.title;
        wrap.appendChild(cap);

        const marker = new maplibregl.Marker({ element: wrap, anchor: 'center' });
        marker.setLngLat([stop.longitude, stop.latitude]).addTo(map);
        markers.push(marker);
      });

      (state.friends || []).forEach((friend) => {
        const wrap = document.createElement('button');
        wrap.type = 'button';
        wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px;background:transparent;border:none;padding:0;cursor:pointer;';

        const circle = document.createElement('div');
        circle.style.cssText = 'width:38px;height:38px;border-radius:999px;border:2.5px solid #34D399;background:linear-gradient(135deg,' + friend.avatarColors[0] + ',' + friend.avatarColors[1] + ');color:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:12px;font-weight:800;box-shadow:0 0 0 4px rgba(16,185,129,0.25),0 6px 14px rgba(0,0,0,0.5);';
        if (friend.avatarUrl) {
          const img = document.createElement('img');
          img.src = friend.avatarUrl;
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
          img.onerror = () => { img.remove(); circle.textContent = friend.initials; };
          circle.appendChild(img);
        } else {
          circle.textContent = friend.initials;
        }
        wrap.appendChild(circle);

        const tag = document.createElement('span');
        tag.style.cssText = 'padding:2px 7px;border-radius:999px;background:rgba(9,21,18,0.92);border:1px solid rgba(52,211,153,0.45);color:#6EE7B7;font-size:10px;font-weight:700;white-space:nowrap;';
        tag.textContent = friend.label;
        wrap.appendChild(tag);

        wrap.onclick = () => postToNative({ type: 'selectFriend', id: friend.userId });
        const marker = new maplibregl.Marker({ element: wrap, anchor: 'center' });
        marker.setLngLat([friend.longitude, friend.latitude]).addTo(map);
        markers.push(marker);
      });

      (state.memoryPins || []).forEach((mPin) => {
        const wrap = document.createElement('button');
        wrap.type = 'button';
        wrap.style.cssText = 'position:relative;width:50px;height:50px;border-radius:14px;border:2.5px solid #fff;background:#0F172A;padding:0;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,0.55);';
        const img = document.createElement('img');
        img.src = mPin.photoUrl;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:11px;display:block;';
        wrap.appendChild(img);
        const badge = document.createElement('span');
        badge.style.cssText = 'position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:' + (mPin.count > 1 ? '#38BDF8' : '#10B981') + ';border:2px solid #fff;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;';
        badge.textContent = mPin.count > 1 ? String(mPin.count) : '★';
        wrap.appendChild(badge);
        wrap.onclick = () => postToNative({ type: 'selectMemoryPin', id: mPin.id });
        const marker = new maplibregl.Marker({ element: wrap, anchor: 'center' });
        marker.setLngLat([mPin.longitude, mPin.latitude]).addTo(map);
        markers.push(marker);
      });
    }

    window.__zelroSync = function(next) {
      state = next;
      renderMarkers();
      enhanceStyleAndRoute();
      if (next.routeStops && next.routeStops.length >= 2 && (!prevCam || prevCam.routeCount !== next.routeStops.length)) {
        fitVisible();
        prevCam = { lng: next.center[0], lat: next.center[1], zoom: next.zoom, routeCount: next.routeStops.length };
        return;
      }
      if (!prevCam || Math.abs(prevCam.lng - next.center[0]) > 1e-6 || Math.abs(prevCam.lat - next.center[1]) > 1e-6 || Math.abs(prevCam.zoom - next.zoom) > 1e-4) {
        prevCam = { lng: next.center[0], lat: next.center[1], zoom: next.zoom, routeCount: (next.routeStops || []).length };
        map.flyTo({ center: next.center, zoom: next.zoom, duration: 680 });
      }
    };
  </script>
</body>
</html>`;
}
