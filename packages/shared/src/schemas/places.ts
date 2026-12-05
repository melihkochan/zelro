import { z } from 'zod';
import { currencyCodeSchema } from '../finance/currencies';

export const PLACE_CATEGORIES = [
  'cafe',
  'restaurant',
  'nature',
  'nightlife',
  'hotel',
  'landmark',
  'photo_spot',
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

export const SOCIAL_SOURCE_PLATFORMS = [
  'instagram',
  'tiktok',
  'youtube',
  'maps',
  'manual',
] as const;
export type SocialSourcePlatform = (typeof SOCIAL_SOURCE_PLATFORMS)[number];

export const placeCategorySchema = z.enum(PLACE_CATEGORIES);
export const socialSourceSchema = z.enum(SOCIAL_SOURCE_PLATFORMS);

export const extractPlaceFromLinkSchema = z.object({
  url: z.string().trim().url('Geçerli bir sosyal medya veya harita linki gir'),
  note: z.string().trim().max(240).optional(),
});

/**
 * Detects the originating platform from a shared social/maps URL.
 */
export function detectSocialSource(url: string): SocialSourcePlatform {
  const lower = url.trim().toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
    return 'instagram';
  }
  if (lower.includes('tiktok.com') || lower.includes('vt.tiktok.com')) {
    return 'tiktok';
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'youtube';
  }
  if (
    lower.includes('maps.google') ||
    lower.includes('goo.gl/maps') ||
    lower.includes('maps.app.goo.gl') ||
    lower.includes('maps.apple.com')
  ) {
    return 'maps';
  }
  return 'manual';
}

export const savedPlaceSchema = z.object({
  title: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(48),
  country: z.string().trim().min(2).max(48).default('Türkiye'),
  neighborhood: z.string().trim().max(64).optional(),
  category: placeCategorySchema.default('cafe'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  sourcePlatform: socialSourceSchema.default('manual'),
  sourceUrl: z.string().trim().url().optional(),
  aiSummary: z.string().trim().max(280).optional(),
  estimatedCostMinor: z.number().int().nonnegative().default(0),
  currency: currencyCodeSchema.default('TRY'),
});

export const tripStopSchema = z.object({
  groupId: z.string().trim().min(1),
  dayNumber: z.number().int().min(1).max(30),
  orderIndex: z.number().int().min(0).max(100),
  timeLabel: z.string().trim().min(2).max(24),
  title: z.string().trim().min(2).max(80),
  category: placeCategorySchema.default('landmark'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  estimatedCostMinor: z.number().int().nonnegative().default(0),
  notes: z.string().trim().max(240).optional(),
});

export type ExtractPlaceFromLinkInput = z.infer<typeof extractPlaceFromLinkSchema>;
export type SavedPlaceInput = z.infer<typeof savedPlaceSchema>;
export type TripStopInput = z.infer<typeof tripStopSchema>;
