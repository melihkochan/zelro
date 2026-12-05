import {
  ArrowDownLeft,
  BedDouble,
  Cloud,
  Coffee,
  Compass,
  Fuel,
  Mountain,
  Music2,
  Play,
  Receipt,
  ShoppingBag,
  Tv,
  Utensils,
  Zap,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';

interface MerchantStyle {
  darkColor: string;
  lightColor: string;
  rgb: string;
  renderIcon: (size: number, color: string) => React.ReactNode;
}

function resolveMerchantStyle(merchantKey?: string): MerchantStyle {
  const key = (merchantKey ?? '').toLowerCase();

  if (key.includes('credit') || key.includes('alacak') || key.includes('transfer')) {
    return {
      darkColor: '#34D399',
      lightColor: '#059669',
      rgb: '16, 185, 129',
      renderIcon: (s, c) => <ArrowDownLeft size={s} color={c} strokeWidth={2.2} />,
    };
  }
  if (
    key.includes('otel') ||
    key.includes('konaklama') ||
    key.includes('bungalov') ||
    key.includes('villa') ||
    key.includes('hotel')
  ) {
    return {
      darkColor: '#818CF8',
      lightColor: '#4F46E5',
      rgb: '99, 102, 241',
      renderIcon: (s, c) => <BedDouble size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('kahve') || key.includes('kafe') || key.includes('cafe')) {
    return {
      darkColor: '#FBBF24',
      lightColor: '#D97706',
      rgb: '245, 158, 11',
      renderIcon: (s, c) => <Coffee size={s} color={c} strokeWidth={2} />,
    };
  }
  if (
    key.includes('balık') ||
    key.includes('yemek') ||
    key.includes('restoran') ||
    key.includes('restaurant') ||
    key.includes('masa') ||
    key.includes('sofra')
  ) {
    return {
      darkColor: '#FB923C',
      lightColor: '#EA580C',
      rgb: '249, 115, 22',
      renderIcon: (s, c) => <Utensils size={s} color={c} strokeWidth={2} />,
    };
  }
  if (
    key.includes('mağara') ||
    key.includes('kale') ||
    key.includes('şelale') ||
    key.includes('doğa') ||
    key.includes('sahil') ||
    key.includes('plaj') ||
    key.includes('viewpoint') ||
    key.includes('nature')
  ) {
    return {
      darkColor: '#38BDF8',
      lightColor: '#0284C7',
      rgb: '56, 189, 248',
      renderIcon: (s, c) => <Mountain size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('migros') || key.includes('market')) {
    return {
      darkColor: '#FB923C',
      lightColor: '#EA580C',
      rgb: '249, 115, 22',
      renderIcon: (s, c) => <ShoppingBag size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('spotify')) {
    return {
      darkColor: '#4ADE80',
      lightColor: '#16A34A',
      rgb: '34, 197, 94',
      renderIcon: (s, c) => <Music2 size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('netflix')) {
    return {
      darkColor: '#FB7185',
      lightColor: '#E11D48',
      rgb: '244, 63, 94',
      renderIcon: (s, c) => <Tv size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('icloud')) {
    return {
      darkColor: '#38BDF8',
      lightColor: '#0284C7',
      rgb: '14, 165, 233',
      renderIcon: (s, c) => <Cloud size={s} color={c} strokeWidth={2} />,
    };
  }
  if (key.includes('youtube')) {
    return {
      darkColor: '#F87171',
      lightColor: '#DC2626',
      rgb: '239, 68, 68',
      renderIcon: (s, c) => <Play size={s} color={c} strokeWidth={2} />,
    };
  }
  if (
    key.includes('fatura') ||
    key.includes('elektrik') ||
    key.includes('internet') ||
    key.includes('ev')
  ) {
    return {
      darkColor: '#A78BFA',
      lightColor: '#7C3AED',
      rgb: '139, 92, 246',
      renderIcon: (s, c) => <Zap size={s} color={c} strokeWidth={2} />,
    };
  }
  if (
    key.includes('ulaşım') ||
    key.includes('akaryakıt') ||
    key.includes('yakıt') ||
    key.includes('benzin')
  ) {
    return {
      darkColor: '#F472B6',
      lightColor: '#DB2777',
      rgb: '236, 72, 153',
      renderIcon: (s, c) => <Fuel size={s} color={c} strokeWidth={2} />,
    };
  }
  if (
    key.includes('eğlence') ||
    key.includes('tatil') ||
    key.includes('tekne') ||
    key.includes('gezi')
  ) {
    return {
      darkColor: '#22D3EE',
      lightColor: '#0891B2',
      rgb: '6, 182, 212',
      renderIcon: (s, c) => <Compass size={s} color={c} strokeWidth={2} />,
    };
  }

  return {
    darkColor: '#34D399',
    lightColor: '#059669',
    rgb: '16, 185, 129',
    renderIcon: (s, c) => <Receipt size={s} color={c} strokeWidth={2} />,
  };
}

interface MerchantIconProps {
  merchantKey?: string;
  size?: number;
}

export function MerchantIcon({ merchantKey, size = 42 }: MerchantIconProps) {
  const { theme } = useUniwind();
  const isDark = theme === 'dark';
  const style = resolveMerchantStyle(merchantKey);
  const iconSize = Math.round(size * 0.46);
  const iconColor = isDark ? style.darkColor : style.lightColor;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.34),
        backgroundColor: `rgba(${style.rgb}, ${isDark ? 0.16 : 0.11})`,
        borderWidth: 1,
        borderColor: `rgba(${style.rgb}, ${isDark ? 0.28 : 0.20})`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {style.renderIcon(iconSize, iconColor)}
    </View>
  );
}
