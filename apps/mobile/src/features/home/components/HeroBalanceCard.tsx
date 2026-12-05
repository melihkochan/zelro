import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Lock, TrendingUp } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { BalanceCounter } from '@/components/motion/BalanceCounter';
import { LivePulseDot, SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { SparklineAreaChart } from '@/components/motion/SparklineAreaChart';
import { ZText } from '@/components/ui/ZText';
import type { DisplayCurrency } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic } from '@/lib/haptics';

interface HeroBalanceCardProps {
  netMinor: number;
  trendPercent: number;
  currency: DisplayCurrency;
  hidden: boolean;
  hasActivity?: boolean;
  onToggleHidden: () => void;
  onCycleCurrency: () => void;
}

const HERO_SPARKLINE_POINTS = [18, 22, 19, 27, 25, 34, 31, 42, 49];
const HERO_EMPTY_SPARKLINE = [10, 10, 10, 10, 10];

export function HeroBalanceCard({
  netMinor,
  trendPercent,
  currency,
  hidden,
  hasActivity = false,
  onToggleHidden,
  onCycleCurrency,
}: HeroBalanceCardProps) {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const gradientColors: [string, string, string] = isLight
    ? ['#065F46', '#064E3B', '#0F172A']
    : ['#0C3B2B', '#091A1D', '#0B0E14'];

  return (
    <View
      className="rounded-4xl overflow-hidden relative"
      style={{
        borderWidth: 1,
        borderColor: 'rgba(52, 211, 153, 0.28)',
        borderTopColor: 'rgba(255, 255, 255, 0.14)',
      }}
    >
      <SpecularHighlight tintColor="rgba(110, 231, 183, 0.65)" />
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 20, gap: 14 }}
      >
        {/* Top Row: Title + Eye left | Currency pill + Live vault badge right */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <ZText
              weight="semibold"
              style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.78)' }}
            >
              Toplam Varlıkların
            </ZText>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                onToggleHidden();
              }}
              accessibilityLabel={hidden ? 'Bakiyeyi Göster' : 'Bakiyeyi Gizle'}
              style={{
                width: 24,
                height: 24,
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {hidden ? (
                <EyeOff size={12} color="#D1FAE5" />
              ) : (
                <Eye size={12} color="#D1FAE5" />
              )}
            </Pressable>
          </View>

          <View className="flex-row items-center gap-1.5">
            <View
              className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.10)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.18)',
              }}
            >
              <LivePulseDot size={5} color="#34D399" />
              <Lock size={10} color="#34D399" />
              <ZText
                weight="semibold"
                style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.92)' }}
              >
                İzole Kasa
              </ZText>
            </View>

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                onCycleCurrency();
              }}
              style={{
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.10)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.18)',
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <ZText weight="bold" style={{ fontSize: 11, color: '#FFFFFF' }}>
                {currency} ⇄
              </ZText>
            </Pressable>
          </View>
        </View>

        {/* Main Split Row: Giant Balance + Trend left | Glowing Sparkline right */}
        <View className="flex-row items-end justify-between gap-2 pt-0.5">
          <View className="flex-1 gap-1.5">
            <ZText
              weight="medium"
              style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.62)' }}
            >
              Net Grup Dengen
            </ZText>
            <BalanceCounter
              amountMinor={netMinor}
              currency={currency}
              hidden={hidden}
            />
            <View className="flex-row items-center gap-1.5 pt-0.5">
              <View
                className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
                style={{
                  backgroundColor: 'rgba(52, 211, 153, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(52, 211, 153, 0.28)',
                }}
              >
                <TrendingUp size={10} color="#6EE7B7" />
                <ZText weight="bold" tabular style={{ color: '#6EE7B7', fontSize: 11 }}>
                  %{trendPercent}
                </ZText>
              </View>
              <ZText
                weight="medium"
                style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.65)' }}
              >
                {hasActivity || netMinor !== 0 ? '· Geçen aya göre' : '· Başlamaya hazır'}
              </ZText>
            </View>
          </View>

          <SparklineAreaChart
            values={hasActivity || netMinor !== 0 ? HERO_SPARKLINE_POINTS : HERO_EMPTY_SPARKLINE}
            width={120}
            height={54}
            strokeColor="#34D399"
            gradientTopColor="#10B981"
          />
        </View>
      </LinearGradient>
    </View>
  );
}
