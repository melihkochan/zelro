import { Platform } from 'react-native';

export interface CoordinatesResult {
  ok: boolean;
  latitude?: number;
  longitude?: number;
  reason?: string;
}

/**
 * Requests foreground GPS coordinates via expo-location (native) or Geolocation API (web).
 */
export async function requestCurrentCoordinates(): Promise<CoordinatesResult> {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return {
          ok: false,
          reason: 'Tarayıcıda konum servisi desteklenmiyor.',
        };
      }

      return await new Promise<CoordinatesResult>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              ok: true,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            }),
          (err) =>
            resolve({
              ok: false,
              reason:
                err.code === 1
                  ? 'Konum izni tarayıcıda verilmedi.'
                  : 'Anlık konum alınamadı.',
            }),
          { enableHighAccuracy: false, timeout: 6000 },
        );
      });
    }

    const Location = await import('expo-location');
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return { ok: false, reason: 'Konum izni reddedildi.' };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      ok: true,
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch {
    return { ok: false, reason: 'Konum alınırken beklenmeyen bir hata oluştu.' };
  }
}
