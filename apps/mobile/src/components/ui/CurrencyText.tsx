import { formatMinorUnits, type CurrencyCode } from '@zelro/shared';
import React from 'react';
import { StyleSheet, type TextProps } from 'react-native';
import { ZText, type ZFontWeight } from './ZText';

interface CurrencyTextProps extends TextProps {
  amountMinor: number;
  currency: CurrencyCode;
  showSign?: boolean;
  weight?: ZFontWeight;
  className?: string;
  fadeDecimal?: boolean;
}

export function CurrencyText({
  amountMinor,
  currency,
  showSign = false,
  weight = 'semibold',
  className = '',
  fadeDecimal = true,
  style,
  ...rest
}: CurrencyTextProps) {
  const formatted = formatMinorUnits(Math.abs(amountMinor), currency, 'tr-TR');
  const prefix =
    amountMinor < 0 ? '-' : showSign && amountMinor > 0 ? '+' : '';
  const full = `${prefix}${formatted}`;
  const commaIdx = fadeDecimal ? full.lastIndexOf(',') : -1;

  if (commaIdx <= 0) {
    return (
      <ZText
        weight={weight}
        tabular
        className={`text-foreground ${className}`}
        style={style}
        {...rest}
      >
        {full}
      </ZText>
    );
  }

  const wholePart = full.slice(0, commaIdx);
  const decimalPart = full.slice(commaIdx);
  const flatStyle = StyleSheet.flatten(style);
  const baseSize = typeof flatStyle?.fontSize === 'number' ? flatStyle.fontSize : undefined;

  return (
    <ZText
      weight={weight}
      tabular
      className={`text-foreground ${className}`}
      style={style}
      {...rest}
    >
      {wholePart}
      <ZText
        weight={weight}
        tabular
        className={className}
        style={[
          flatStyle,
          {
            opacity: 0.58,
            fontSize: baseSize ? Math.max(10, Math.round(baseSize * 0.78)) : undefined,
          },
        ]}
      >
        {decimalPart}
      </ZText>
    </ZText>
  );
}
