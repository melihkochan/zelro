import { z } from 'zod';

export const SUPPORTED_CURRENCIES = [
  'TRY',
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'CHF',
  'JPY',
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const currencyCodeSchema = z.enum(SUPPORTED_CURRENCIES);

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  minorUnitDigits: number;
}

export const CURRENCY_METADATA: Record<CurrencyCode, CurrencyMeta> = {
  TRY: { code: 'TRY', symbol: '₺', name: 'Turkish Lira', minorUnitDigits: 2 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', minorUnitDigits: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', minorUnitDigits: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', minorUnitDigits: 2 },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', minorUnitDigits: 2 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', minorUnitDigits: 2 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', minorUnitDigits: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', minorUnitDigits: 0 },
};

/**
 * Formats an integer minor-unit amount (e.g. kurus/cents) for display without
 * using float arithmetic in domain calculations.
 */
export function formatMinorUnits(
  amountMinor: number,
  currency: CurrencyCode,
  locale = 'tr-TR',
): string {
  const meta = CURRENCY_METADATA[currency];
  const divisor = Math.pow(10, meta.minorUnitDigits);
  const majorValue = amountMinor / divisor;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.minorUnitDigits,
      maximumFractionDigits: meta.minorUnitDigits,
    }).format(majorValue);
  } catch {
    const sign = amountMinor < 0 ? '-' : '';
    const absMajor = Math.abs(majorValue).toFixed(meta.minorUnitDigits);
    return `${sign}${meta.symbol}${absMajor}`;
  }
}
