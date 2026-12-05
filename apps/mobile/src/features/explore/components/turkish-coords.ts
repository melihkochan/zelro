const TURKISH_COORDS_LOOKUP: Array<{
  keywords: string[];
  latitude: number;
  longitude: number;
}> = [
  { keywords: ['ceneviz', 'kalesi'], latitude: 41.0846, longitude: 31.0979 },
  { keywords: ['fakilli', 'magara'], latitude: 41.0458, longitude: 31.1782 },
  { keywords: ['cuhalli', 'plaj', 'sahil'], latitude: 41.0914, longitude: 31.1322 },
  { keywords: ['akcakoca'], latitude: 41.0882, longitude: 31.119 },
  { keywords: ['duzce'], latitude: 40.8438, longitude: 31.1565 },
  { keywords: ['bolu', 'abant'], latitude: 40.735, longitude: 31.6061 },
  { keywords: ['istanbul', 'kadikoy', 'besiktas', 'galata', 'karakoy'], latitude: 41.0082, longitude: 28.9784 },
  { keywords: ['ankara'], latitude: 39.9334, longitude: 32.8597 },
  { keywords: ['izmir', 'alacati', 'cesme'], latitude: 38.4237, longitude: 27.1428 },
  { keywords: ['antalya', 'kas', 'kalkan'], latitude: 36.8969, longitude: 30.7133 },
  { keywords: ['mugla', 'bodrum', 'fethiye', 'marmaris'], latitude: 37.0344, longitude: 27.4305 },
  { keywords: ['kapadokya', 'nevsehir', 'urgup'], latitude: 38.6431, longitude: 34.8289 },
  { keywords: ['trabzon', 'uzungol'], latitude: 41.0015, longitude: 39.7178 },
  { keywords: ['bursa', 'uludag'], latitude: 40.1885, longitude: 29.061 },
  { keywords: ['canakkale', 'bozcaada'], latitude: 40.1553, longitude: 26.4142 },
  { keywords: ['eskisehir'], latitude: 39.7767, longitude: 30.5206 },
];

export function normalizeForCoordMatch(raw: string): string {
  const trMap: Record<string, string> = {
    ç: 'c',
    Ç: 'c',
    ğ: 'g',
    Ğ: 'g',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    Ö: 'o',
    ş: 's',
    Ş: 's',
    ü: 'u',
    Ü: 'u',
  };
  return raw
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase();
}

export function resolveTurkishCoords(
  city: string,
  neighborhood: string,
  title: string,
): { latitude: number; longitude: number } {
  const haystack = normalizeForCoordMatch(`${title} ${neighborhood} ${city}`);
  let baseLat = 39.9208;
  let baseLon = 32.8541;
  let exactLandmark = false;

  for (const entry of TURKISH_COORDS_LOOKUP) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      baseLat = entry.latitude;
      baseLon = entry.longitude;
      exactLandmark =
        entry.keywords.includes('ceneviz') ||
        entry.keywords.includes('fakilli') ||
        entry.keywords.includes('cuhalli');
      break;
    }
  }

  if (exactLandmark) {
    return { latitude: baseLat, longitude: baseLon };
  }

  let hash = 0;
  for (let i = 0; i < title.length; i += 1) {
    hash = (hash * 31 + title.charCodeAt(i)) % 1000;
  }
  const latOffset = ((hash % 40) - 20) * 0.0003;
  const lonOffset = ((((hash / 40) | 0) % 40) - 20) * 0.0004;
  return {
    latitude: Number((baseLat + latOffset).toFixed(4)),
    longitude: Number((baseLon + lonOffset).toFixed(4)),
  };
}
