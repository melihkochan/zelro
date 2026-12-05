import React from 'react';
import { Text, type TextProps } from 'react-native';

export type ZFontWeight =
  | 'regular'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'extrabold';

const FONT_MAP: Record<ZFontWeight, string> = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export interface ZTextProps extends TextProps {
  weight?: ZFontWeight;
  tabular?: boolean;
  className?: string;
}

export function ZText({
  weight = 'regular',
  tabular = false,
  className = '',
  style,
  children,
  ...rest
}: ZTextProps) {
  return (
    <Text
      className={`text-foreground ${className}`}
      style={[
        { fontFamily: FONT_MAP[weight] },
        tabular ? { fontVariant: ['tabular-nums'] } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
