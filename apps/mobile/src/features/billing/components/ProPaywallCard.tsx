import { PLAN_LIMITS } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Chip, Surface } from 'heroui-native';
import { Check, Crown, ShieldCheck, Sparkles, X, Zap } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { WaveReveal } from '@/components/motion/WaveReveal';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

interface ProPaywallCardProps {
  visible: boolean;
  onClose: () => void;
  onUpgradePreview: () => void;
}

type PlanChoice = 'monthly' | 'yearly' | 'trial';

const PLAN_OPTIONS: Array<{
  id: PlanChoice;
  title: string;
  subtitle: string;
  price: string;
  badge?: string;
}> = [
  {
    id: 'monthly',
    title: 'Aylık Plan',
    subtitle: 'Her ay yenilenir',
    price: '₺149,90 / ay',
  },
  {
    id: 'yearly',
    title: 'Yıllık Plan',
    subtitle: 'Ayda sadece ₺74,99 · %50 Tasarruf',
    price: '₺899,90 / yıl',
    badge: 'EN POPÜLER',
  },
  {
    id: 'trial',
    title: '7 Gün Ücretsiz Dene',
    subtitle: 'İstediğin zaman tek tıkla iptal',
    price: '₺0,00 bugün',
  },
];

const COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  pro: string;
}> = [
  { feature: 'Finans Takibi', free: 'Temel takip', pro: 'Gelişmiş analiz & hedefler' },
  { feature: 'Gruplar & Rapor', free: `${PLAN_LIMITS.free.maxActiveGroups ?? 5} aktif grup`, pro: 'Sınırsız grup & rapor' },
  { feature: 'Mekan & Anılar', free: 'Mekan kaydetme', pro: 'Koleksiyon & Anı Haritası' },
  { feature: 'Zelro AI', free: '5 soru / gün', pro: 'Sınırsız AI + Taslaklar' },
  { feature: 'Gezi Planı', free: 'Temel rota', pro: 'Gelişmiş Travel Mode' },
];

export function ProPaywallCard({
  visible,
  onClose,
  onUpgradePreview,
}: ProPaywallCardProps) {
  const [celebrating, setCelebrating] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanChoice>('yearly');
  const upgradedRef = useRef(false);

  const commitUpgradeOnce = () => {
    if (upgradedRef.current) return;
    upgradedRef.current = true;
    onUpgradePreview();
  };

  useEffect(() => {
    if (!visible) {
      setCelebrating(false);
      upgradedRef.current = false;
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(140)}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.82)',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingHorizontal: 12,
          paddingBottom: 18,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <Animated.View
          entering={SlideInDown.springify().damping(22).stiffness(240).mass(0.85)}
          style={{ width: '100%', maxWidth: 416, maxHeight: '88%' }}
        >
          <Surface
            variant="default"
            className="rounded-4xl bg-surface border border-border-strong overflow-hidden relative"
          >
            <WaveReveal
              revealed={celebrating}
              type="vertical"
              duration={1.5}
              distortion={24}
              colors={['#10b981', '#34d399', '#38bdf8', '#fde68a', '#059669']}
              onRevealComplete={(isRevealed) => {
                if (isRevealed) {
                  commitUpgradeOnce();
                }
              }}
              revealedContent={
                <View className="flex-1 p-6 items-center justify-center gap-4 bg-surface">
                  <SpecularHighlight tintColor="rgba(16, 185, 129, 0.55)" />

                  <LinearGradient
                    colors={['#6EE7B7', '#10B981', '#047857']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Crown size={30} color="#03150E" strokeWidth={2.4} />
                  </LinearGradient>

                  <View className="items-center gap-1.5">
                    <ZText weight="extrabold" className="text-2xl text-foreground text-center tracking-tight">
                      Zelro Pro&apos;ya Hoş Geldin
                    </ZText>
                    <ZText weight="medium" className="text-xs text-muted text-center leading-4 px-2">
                      Sınırsız Zelro AI, gelişmiş grup raporları, Travel Mode araçları ve anı haritası artık açık.
                    </ZText>
                  </View>

                  <View className="w-full pt-2">
                    <Button
                      variant="primary"
                      size="lg"
                      onPress={() => {
                        commitUpgradeOnce();
                        onClose();
                      }}
                    >
                      <Check size={16} color="#03150E" />
                      <Button.Label>Keşfetmeye Başla</Button.Label>
                    </Button>
                  </View>
                </View>
              }
            >
              <ScrollView style={{ maxHeight: 580 }} showsVerticalScrollIndicator={false}>
                <SpecularHighlight tintColor="rgba(16, 185, 129, 0.55)" />

                {/* Emerald Crystal Header */}
                <LinearGradient
                  colors={['#062D1D', '#0A1713', '#090D12']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ padding: 18, gap: 12 }}
                >
                  <View className="flex-row items-center justify-between">
                    <Chip variant="soft" color="accent" size="sm">
                      <Sparkles size={11} color="#10B981" />
                      <Chip.Label>ZELRO PRO</Chip.Label>
                    </Chip>
                    <Pressable
                      onPress={onClose}
                      accessibilityLabel="Paywall Kapat"
                      className="h-8 w-8 rounded-full items-center justify-center"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.10)' }}
                    >
                      <X size={16} color="#F8FAFC" />
                    </Pressable>
                  </View>

                  <View className="flex-row items-center gap-3">
                    <LinearGradient
                      colors={['#34D399', '#10B981']}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Zap size={24} color="#03150E" fill="#03150E" />
                    </LinearGradient>
                    <View className="flex-1">
                      <ZText weight="extrabold" style={{ fontSize: 19, color: '#FFFFFF' }}>
                        Tüm Ekosistemi Sınırsız Aç
                      </ZText>
                      <ZText weight="medium" style={{ fontSize: 11, color: '#A7F3D0', marginTop: 2 }}>
                        Verilerine erişim ve temel güvenlik her zaman ücretsiz kalır.
                      </ZText>
                    </View>
                  </View>
                </LinearGradient>

                <View className="p-4 gap-3.5">
                  {/* Plan Selector Cards */}
                  <View className="gap-2">
                    {PLAN_OPTIONS.map((plan) => {
                      const active = selectedPlan === plan.id;
                      return (
                        <Pressable
                          key={plan.id}
                          onPress={() => {
                            triggerLightHaptic();
                            setSelectedPlan(plan.id);
                          }}
                          className="rounded-2xl border p-3.5 flex-row items-center justify-between gap-2 relative"
                          style={{
                            backgroundColor: active
                              ? 'rgba(16, 185, 129, 0.12)'
                              : 'rgba(148, 163, 184, 0.06)',
                            borderColor: active ? '#10B981' : 'rgba(148, 163, 184, 0.22)',
                          }}
                        >
                          <View className="flex-1 gap-0.5">
                            <View className="flex-row items-center gap-2">
                              <ZText weight="extrabold" className="text-sm text-foreground">
                                {plan.title}
                              </ZText>
                              {plan.badge ? (
                                <View
                                  className="rounded-full px-2 py-0.5"
                                  style={{ backgroundColor: '#10B981' }}
                                >
                                  <ZText weight="extrabold" style={{ fontSize: 9, color: '#03150E' }}>
                                    {plan.badge}
                                  </ZText>
                                </View>
                              ) : null}
                            </View>
                            <ZText weight="medium" className="text-[11px] text-muted">
                              {plan.subtitle}
                            </ZText>
                          </View>
                          <ZText
                            weight="extrabold"
                            tabular
                            style={{ fontSize: 13, color: active ? '#10B981' : undefined }}
                            className={active ? '' : 'text-foreground'}
                          >
                            {plan.price}
                          </ZText>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Ücretsiz vs Pro Ethical Comparison Table */}
                  <View className="rounded-2xl bg-surface-secondary border border-border p-3 gap-2">
                    <View className="flex-row items-center justify-between pb-1.5 border-b border-border">
                      <ZText weight="extrabold" className="text-[11px] text-muted flex-1">
                        ÖZELLİK
                      </ZText>
                      <ZText weight="extrabold" className="text-[11px] text-muted w-24 text-center">
                        ÜCRETSİZ
                      </ZText>
                      <ZText weight="extrabold" style={{ fontSize: 11, color: '#10B981' }} className="w-28 text-right">
                        ZELRO PRO
                      </ZText>
                    </View>
                    {COMPARISON_ROWS.map((row) => (
                      <View
                        key={row.feature}
                        className="flex-row items-center justify-between py-0.5"
                      >
                        <ZText weight="bold" className="text-[11px] text-foreground flex-1 pr-1">
                          {row.feature}
                        </ZText>
                        <ZText weight="medium" className="text-[10px] text-muted w-24 text-center">
                          {row.free}
                        </ZText>
                        <ZText
                          weight="bold"
                          style={{ fontSize: 10, color: '#10B981' }}
                          className="w-28 text-right"
                        >
                          {row.pro}
                        </ZText>
                      </View>
                    ))}
                  </View>

                  {/* Ethical Data & Security Guarantee */}
                  <View className="flex-row items-center gap-2 px-1">
                    <ShieldCheck size={14} color="#10B981" />
                    <ZText weight="medium" className="text-[10px] text-muted flex-1">
                      Kendi verilerine erişimin ve Biyometrik Kasa güvenliğin asla ücret duvarına koyulmaz.
                    </ZText>
                  </View>

                  <View className="gap-1.5 pt-1">
                    <Button
                      variant="primary"
                      size="lg"
                      onPress={() => {
                        triggerSuccessHaptic();
                        setCelebrating(true);
                      }}
                    >
                      <Sparkles size={16} color="#03150E" />
                      <Button.Label>
                        {selectedPlan === 'trial'
                          ? '7 Gün Ücretsiz Başlat'
                          : selectedPlan === 'yearly'
                            ? 'Yıllık Pro’ya Geç (Önizleme)'
                            : 'Aylık Pro’ya Geç (Önizleme)'}
                      </Button.Label>
                    </Button>
                    <Button variant="ghost" size="sm" onPress={onClose}>
                      <Button.Label>Şimdi Değil</Button.Label>
                    </Button>
                  </View>
                </View>
              </ScrollView>
            </WaveReveal>
          </Surface>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
