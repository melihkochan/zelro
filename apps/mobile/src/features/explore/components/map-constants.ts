import type { PlaceCategory } from '@zelro/shared';
import type { MapStyleMode } from './ZelroVectorMap.types';

export const CATEGORY_COLOR: Record<PlaceCategory, string> = {
  cafe: '#F59E0B',
  restaurant: '#FB7185',
  nature: '#10B981',
  nightlife: '#A855F7',
  hotel: '#38BDF8',
  landmark: '#3B82F6',
  photo_spot: '#EC4899',
};

export const MAP_STYLE_URLS: Record<MapStyleMode, string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  positron: 'https://tiles.openfreemap.org/styles/positron',
};

/**
 * Compact 24x24 Lucide-style SVG path strings for crisp circular HTML map markers.
 */
export const CATEGORY_SVG_PATH: Record<PlaceCategory, string> = {
  cafe: 'M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z M6 2v2 M10 2v2 M14 2v2',
  restaurant: 'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
  nature: 'M12 3l-6 8h4l-4 6h12l-4-6h4z M12 17v5',
  nightlife: 'M12 3l1.9 5.8L20 10.7l-4.5 3.9L16.8 21 12 17.7 7.2 21l1.3-6.4L4 10.7l6.1-1.9z',
  hotel: 'M2 4v16 M2 8h18a2 2 0 0 1 2 2v10 M2 17h20 M6 8v9',
  landmark: 'M12 2L4.5 20.3l.7.7L12 18l6.8 3 .7-.7z',
  photo_spot: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
};

/**
 * Deduplicate place pins that overlap directly with numbered itinerary route stops.
 */
export function filterVisiblePlacesForRoute<
  TPlace extends { latitude: number; longitude: number },
  TStop extends { latitude: number; longitude: number },
>(places: ReadonlyArray<TPlace>, routeStops?: ReadonlyArray<TStop>): TPlace[] {
  if (!routeStops || routeStops.length === 0) return [...places];
  return places.filter(
    (place) =>
      !routeStops.some(
        (stop) =>
          Math.abs(stop.latitude - place.latitude) < 0.0025 &&
          Math.abs(stop.longitude - place.longitude) < 0.0025,
      ),
  );
}
