import { describe, expect, it } from 'vitest';
import {
  detectSocialSource,
  generateZelroPublicId,
  locationShareModeSchema,
  savedPlaceSchema,
  zelroPublicIdSchema,
} from '../index';

describe('social & places shared schemas', () => {
  it('generates valid unambiguous Zelro public IDs', () => {
    for (let i = 0; i < 15; i += 1) {
      const id = generateZelroPublicId();
      expect(zelroPublicIdSchema.safeParse(id).success).toBe(true);
    }
  });

  it('detects social media source platforms accurately', () => {
    expect(detectSocialSource('https://www.instagram.com/reel/C9xDemo123/')).toBe('instagram');
    expect(detectSocialSource('https://vm.tiktok.com/ZM9demo/')).toBe('tiktok');
    expect(detectSocialSource('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
    expect(detectSocialSource('https://maps.app.goo.gl/abc123')).toBe('maps');
    expect(detectSocialSource('https://example.com/blog')).toBe('manual');
  });

  it('validates location privacy modes and saved place payloads', () => {
    expect(locationShareModeSchema.parse('ghost')).toBe('ghost');
    expect(locationShareModeSchema.parse('trip_only')).toBe('trip_only');

    const place = savedPlaceSchema.parse({
      title: 'Kronotrop Moda',
      city: 'İstanbul',
      neighborhood: 'Kadıköy / Moda',
      category: 'cafe',
      latitude: 40.9838,
      longitude: 29.0265,
      sourcePlatform: 'instagram',
      sourceUrl: 'https://www.instagram.com/reel/C9xModaCafe/',
      aiSummary: 'Nitelikli kahve ve kruvasan için ideal mekan.',
      estimatedCostMinor: 35_000,
      currency: 'TRY',
    });

    expect(place.city).toBe('İstanbul');
    expect(place.estimatedCostMinor).toBe(35_000);
  });
});
