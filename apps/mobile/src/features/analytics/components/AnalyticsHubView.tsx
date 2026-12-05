import { formatMinorUnits } from '@zelro/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Button, Card, Chip, InputGroup, ListGroup, Separator } from 'heroui-native';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellOff,
  Calendar,
  ChevronRight,
  Coins,
  Compass,
  Map as MapIcon,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { BudgetDonutRing } from '@/components/motion/BudgetDonutRing';
import {
  DateRangePickerDropdown,
  type DateRange,
} from '@/components/motion/DateRangePicker';
import { MotionCard, SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { AnimatedNumber, NumberTicker } from '@/components/motion/NumberAnimations';
import { SparklineAreaChart } from '@/components/motion/SparklineAreaChart';
import { UnderlineTabs } from '@/components/motion/UnderlineTabs';
import { CurrencyText } from '@/components/ui/CurrencyText';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { MerchantIcon } from '@/components/ui/MerchantIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';
import { AuditFeedItem } from '@/features/audit/components/AuditFeedItem';
import { SavingsGoalsSection } from '@/features/goals/components/SavingsGoalsSection';
import {
  computeCategoryBreakdown,
  computeGlobalCreditsAndDebts,
  computeSubscriptionTotals,
  useDemoWorkspaceStore,
  type SubscriptionCategory,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

type AnalyticsTab = 'budget' | 'goals' | 'subs' | 'assets' | 'audit';
type PeriodKey = 'Bu Ay' | '3 Ay' | '1 Yıl';
type RangeKey = '1G' | '1H' | '1A' | '1Y' | 'Tümü';

const SUB_CATEGORIES: Array<{ key: SubscriptionCategory; label: string; color: string }> = [
  { key: 'entertainment', label: 'Eğlence', color: '#EC4899' },
  { key: 'music', label: 'Müzik', color: '#10B981' },
  { key: 'cloud', label: 'Bulut & Araç', color: '#38BDF8' },
  { key: 'fitness', label: 'Spor', color: '#F59E0B' },
  { key: 'other', label: 'Diğer', color: '#A78BFA' },
];

const CATEGORY_COLORS = ['#10B981', '#F59E0B', '#38BDF8', '#A78BFA', '#FB7185'];
const BUDGET_PRESETS_TL = [5000, 10000, 15000, 25000] as const;

interface AnalyticsHubViewProps {
  showBackButton?: boolean;
}

export function AnalyticsHubView({ showBackButton = true }: AnalyticsHubViewProps) {
  const {
    currentUserId,
    groups,
    places,
    tripStops,
    monthlyBudgetMinor,
    setMonthlyBudgetMinor,
    netWorthMinor,
    subscriptions,
    addSubscription,
    updateSubscriptionPrice,
    toggleSubscriptionUnused,
    deleteSubscription,
    audits,
    toggleSubscriptionReminder,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<AnalyticsTab>('budget');

  useEffect(() => {
    const reqTab = params.tab;
    if (
      reqTab === 'budget' ||
      reqTab === 'goals' ||
      reqTab === 'assets' ||
      reqTab === 'subs' ||
      reqTab === 'audit'
    ) {
      setTab(reqTab);
    }
  }, [params.tab]);

  const [period, setPeriod] = useState<PeriodKey>('Bu Ay');
  const [range, setRange] = useState<RangeKey>('1A');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [budgetEditorOpen, setBudgetEditorOpen] = useState(false);

  const [subFormOpen, setSubFormOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subAmountInput, setSubAmountInput] = useState('');
  const [subDueLabel, setSubDueLabel] = useState('Her ayın 15’i');
  const [subCategory, setSubCategory] = useState<SubscriptionCategory>('music');
  const [subCycle, setSubCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subDayInput, setSubDayInput] = useState('15');
  const [selectedCalDay, setSelectedCalDay] = useState<number | null>(null);
  const [editingPriceSubId, setEditingPriceSubId] = useState<string | null>(null);
  const [priceRaiseInput, setPriceRaiseInput] = useState('');

  const categorySlices = computeCategoryBreakdown(groups);
  const topCategory = categorySlices[0];
  const topSaveMinor = topCategory ? Math.round(topCategory.amountMinor * 0.15) : 0;
  const featuredGroup = groups.find((g) => g.type === 'trip') ?? groups[0];
  const featuredStopsCount = featuredGroup
    ? tripStops.filter((s) => s.groupId === featuredGroup.id).length
    : 0;
  const totalSpentMinor = categorySlices.reduce((sum, s) => sum + s.amountMinor, 0);
  const totalExpensesCount = groups.reduce((sum, g) => sum + g.expenses.length, 0);
  const spentPercent =
    monthlyBudgetMinor > 0
      ? Math.min(100, Math.round((totalSpentMinor / monthlyBudgetMinor) * 100))
      : totalSpentMinor > 0
        ? 100
        : 0;
  const remainingMinor =
    monthlyBudgetMinor > 0 ? Math.max(0, monthlyBudgetMinor - totalSpentMinor) : 0;
  const subTotals = computeSubscriptionTotals(subscriptions);

  const subCategoryBreakdown = useMemo(() => {
    const map = new Map<SubscriptionCategory, number>();
    for (const s of subscriptions) {
      if (!s.active) continue;
      const cat = s.category ?? 'other';
      const monthly = s.billingCycle === 'yearly' ? Math.round(s.amountMinor / 12) : s.amountMinor;
      map.set(cat, (map.get(cat) ?? 0) + monthly);
    }
    return SUB_CATEGORIES.map((c) => {
      const amountMinor = map.get(c.key) ?? 0;
      const share =
        subTotals.monthlyTotalMinor > 0
          ? Math.round((amountMinor / subTotals.monthlyTotalMinor) * 100)
          : 0;
      return { ...c, amountMinor, share };
    }).filter((x) => x.amountMinor > 0);
  }, [subscriptions, subTotals.monthlyTotalMinor]);

  const renewalDaysSet = useMemo(() => {
    const set = new Set<number>();
    for (const s of subscriptions) {
      if (s.active) {
        set.add(s.renewalDay ?? 15);
      }
    }
    return set;
  }, [subscriptions]);

  const displayedSubscriptions = useMemo(
    () =>
      selectedCalDay == null
        ? subscriptions
        : subscriptions.filter((s) => (s.renewalDay ?? 15) === selectedCalDay),
    [subscriptions, selectedCalDay],
  );

  const { netMinor } = computeGlobalCreditsAndDebts(groups, currentUserId);
  const effectiveNetWorthMinor = netWorthMinor + netMinor;

  const expenseTrendValues = useMemo(() => {
    const allExpenses = groups.flatMap((g) => g.expenses);
    if (allExpenses.length === 0) return [0, 0, 0, 0, 0];
    const amounts = allExpenses.map((e) => Math.max(1, Math.round(e.amountMinor / 100)));
    const padded = amounts.length >= 5 ? amounts.slice(0, 6) : [0, ...amounts];
    return padded;
  }, [groups]);

  const assetTrendValues = useMemo(() => {
    if (totalSpentMinor === 0 && effectiveNetWorthMinor === 0) {
      return [0, 0, 0, 0, 0];
    }
    const base = Math.max(10, Math.round(Math.abs(effectiveNetWorthMinor || totalSpentMinor) / 100));
    const scale = range === '1G' ? 0.96 : range === '1H' ? 0.9 : range === '1A' ? 0.8 : 0.65;
    return [
      Math.round(base * scale * 0.7),
      Math.round(base * scale * 0.82),
      Math.round(base * scale * 0.9),
      Math.round(base * 0.95),
      base,
    ];
  }, [totalSpentMinor, effectiveNetWorthMinor, range]);

  const donutSegments = useMemo(
    () =>
      categorySlices.map((slice, idx) => ({
        label: slice.categoryName,
        value: slice.amountMinor,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!,
      })),
    [categorySlices],
  );

  const topSlice = categorySlices[0];
  const spentCenterLabel = `₺${Math.round(totalSpentMinor / 100).toLocaleString('tr-TR')}`;

  const handleAddSub = () => {
    const cleanName = subName.trim();
    const num = Number(subAmountInput.replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
    const amountMinor = Math.round(num * 100);
    const parsedDay = Math.min(31, Math.max(1, Number(subDayInput.replace(/[^0-9]/g, '')) || 15));
    if (!cleanName || amountMinor <= 0) {
      showToast('Abonelik adı ve geçerli tutar gir', 'warning');
      return;
    }
    addSubscription({
      name: cleanName,
      amountMinor,
      dueLabel: subDueLabel.trim() || `Her ayın ${parsedDay}’i`,
      category: subCategory,
      billingCycle: subCycle,
      renewalDay: parsedDay,
    });
    triggerSuccessHaptic();
    showToast(`${cleanName} aboneliği takibe eklendi`, 'success');
    setSubName('');
    setSubAmountInput('');
    setSubFormOpen(false);
  };

  return (
    <ScreenContainer scrollable>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between pt-1">
        {showBackButton ? (
          <Button variant="ghost" size="sm" onPress={() => router.back()}>
            <ArrowLeft size={16} color="#8B93A7" />
            <Button.Label>Geri</Button.Label>
          </Button>
        ) : (
          <ZText weight="extrabold" className="text-2xl text-foreground tracking-tight">
            Analiz
          </ZText>
        )}

        <View className="flex-row items-center gap-2">
          <Chip variant="soft" color="accent" size="sm" className="self-center">
            <Chip.Label>FİNANS MERKEZİ</Chip.Label>
          </Chip>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              openSheet({ type: 'add-expense' });
            }}
            accessibilityLabel="Analizden Harcama Ekle"
            className="h-8 w-8 rounded-full bg-surface-secondary border border-border items-center justify-center"
          >
            <Plus size={15} color="#10B981" />
          </Pressable>
        </View>
      </View>

      {showBackButton ? (
        <View className="gap-0.5">
          <ZText weight="extrabold" className="text-2xl tracking-tight text-foreground">
            Analiz
          </ZText>
          <ZText weight="medium" className="text-xs text-muted">
            Bütçe dağılımı, enflasyon kalkanı, abonelikler ve denetim akışı
          </ZText>
        </View>
      ) : null}

      {/* Period Filter Pills + DateRangePickerDropdown */}
      <View className="gap-2.5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 flex-row gap-1 bg-surface-secondary border border-border rounded-2xl p-1">
            {(['Bu Ay', '3 Ay', '1 Yıl'] as PeriodKey[]).map((p) => {
              const active = period === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => {
                    triggerLightHaptic();
                    setPeriod(p);
                  }}
                  className={`flex-1 items-center py-1.5 rounded-xl ${
                    active ? 'bg-accent' : ''
                  }`}
                >
                  <ZText
                    weight="bold"
                    style={{ fontSize: 11, color: active ? '#03150E' : '#94A3B8' }}
                  >
                    {p}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <DateRangePickerDropdown
          value={dateRange}
          onValueChange={setDateRange}
          placeholder="Tarih aralığı filtrele"
        />
      </View>

      <UnderlineTabs
        value={tab}
        onChange={setTab}
        items={[
          { key: 'budget', label: 'Bütçe' },
          { key: 'goals', label: 'Hedefler' },
          { key: 'subs', label: 'Abonelik' },
          { key: 'assets', label: 'Varlık' },
          { key: 'audit', label: 'Denetim' },
        ]}
      />

      {tab === 'budget' ? (
        <View className="gap-4">
          {/* Multi-Segment Category Donut Card */}
          <MotionCard index={0}>
            <Card className="bg-surface border border-border rounded-3xl p-5 overflow-hidden relative gap-4">
              <SpecularHighlight tintColor="rgba(52, 211, 153, 0.42)" />
              <View className="flex-row items-center gap-4">
                <BudgetDonutRing
                  percent={spentPercent}
                  size={134}
                  strokeWidth={14}
                  segments={donutSegments}
                  centerTitle={spentCenterLabel}
                  centerSubtitle="Gider"
                />

                {categorySlices.length === 0 ? (
                  <View className="flex-1 gap-2">
                    <ZText weight="bold" className="text-xs text-foreground">
                      Henüz harcama eklenmedi
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted leading-4">
                      Grup masrafları eklendikçe kategori kırılımı burada otomatik hesaplanır.
                    </ZText>
                    <Button
                      variant="secondary"
                      size="sm"
                      onPress={() =>
                        openSheet(
                          groups.length === 0
                            ? { type: 'create-group' }
                            : { type: 'add-expense' },
                        )
                      }
                    >
                      <Button.Label>
                        {groups.length === 0 ? 'Grup Oluştur' : 'Harcama Ekle'}
                      </Button.Label>
                    </Button>
                  </View>
                ) : (
                  <View className="flex-1 gap-2">
                    {categorySlices.slice(0, 5).map((slice, idx) => {
                      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!;
                      return (
                        <View
                          key={slice.categoryName}
                          className="flex-row items-center justify-between gap-2"
                        >
                          <View className="flex-row items-center gap-2 flex-1">
                            <View
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: 999,
                                backgroundColor: color,
                              }}
                            />
                            <ZText
                              weight="medium"
                              className="text-xs text-foreground"
                              numberOfLines={1}
                            >
                              {slice.categoryName}
                            </ZText>
                          </View>
                          <ZText weight="bold" tabular className="text-xs text-foreground">
                            %{slice.sharePercent}
                          </ZText>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              <View className="h-[1px] bg-border" />

              <View className="flex-row justify-between items-center">
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setBudgetEditorOpen((v) => !v);
                  }}
                >
                  <ZText weight="medium" className="text-[11px] text-muted">
                    Aylık Hedef Bütçe ✎
                  </ZText>
                  <AnimatedNumber
                    value={monthlyBudgetMinor}
                    format={(v) => formatMinorUnits(Math.round(v), 'TRY', 'tr-TR')}
                    fontSize={17}
                  />
                </Pressable>
                <View className="items-center">
                  <ZText weight="medium" className="text-[11px] text-muted">
                    Harcanan
                  </ZText>
                  <NumberTicker
                    value={Math.round(totalSpentMinor / 100)}
                    prefix="₺"
                    decimals={0}
                    fontSize={16}
                  />
                </View>
                <View className="items-end">
                  <ZText weight="medium" className="text-[11px] text-muted">
                    Kalan
                  </ZText>
                  <AnimatedNumber
                    value={remainingMinor}
                    format={(v) => formatMinorUnits(Math.round(v), 'TRY', 'tr-TR')}
                    fontSize={16}
                    color="#10B981"
                  />
                </View>
              </View>

              {monthlyBudgetMinor === 0 || budgetEditorOpen ? (
                <View className="gap-2 rounded-2xl bg-surface-secondary border border-border p-3">
                  <ZText weight="bold" className="text-[11px] text-muted">
                    AYLIK BÜTÇE HEDEFİ SEÇ
                  </ZText>
                  <View className="flex-row flex-wrap gap-1.5">
                    {BUDGET_PRESETS_TL.map((tl) => {
                      const targetMinor = tl * 100;
                      const active = monthlyBudgetMinor === targetMinor;
                      return (
                        <Pressable
                          key={tl}
                          onPress={() => {
                            setMonthlyBudgetMinor(targetMinor);
                            setBudgetEditorOpen(false);
                            triggerSuccessHaptic();
                            showToast(`Aylık bütçe hedefi ₺${tl.toLocaleString('tr-TR')} olarak ayarlandı`, 'success');
                          }}
                          className={`rounded-full px-3 py-1 border ${
                            active
                              ? 'bg-accent border-accent'
                              : 'bg-surface border-border'
                          }`}
                        >
                          <ZText
                            weight="bold"
                            tabular
                            style={{ fontSize: 11, color: active ? '#03150E' : '#10B981' }}
                          >
                            ₺{tl.toLocaleString('tr-TR')}
                          </ZText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </Card>
          </MotionCard>

          {/* Harcama Trendi Glowing Sparkline Card */}
          <MotionCard index={1}>
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-3 overflow-hidden relative">
              <SpecularHighlight tintColor="rgba(16, 185, 129, 0.35)" />
              <View className="flex-row items-center justify-between">
                <ZText weight="bold" className="text-sm text-foreground">
                  Harcama Trendi
                </ZText>
                <Chip variant="soft" color="success" size="sm" className="self-center">
                  <TrendingUp size={11} color="#10B981" />
                  <Chip.Label>
                    {totalExpensesCount > 0 ? `${totalExpensesCount} işlem` : 'Veri bekleniyor'}
                  </Chip.Label>
                </Chip>
              </View>

              <View className="items-center pt-1">
                <SparklineAreaChart
                  values={expenseTrendValues}
                  width={326}
                  height={92}
                  strokeColor="#10B981"
                  gradientTopColor="#10B981"
                />
              </View>

              <View className="flex-row justify-between px-1">
                <ZText weight="medium" className="text-[10px] text-muted">
                  Başlangıç
                </ZText>
                <ZText weight="medium" className="text-[10px] text-muted">
                  {period}
                </ZText>
                <ZText weight="medium" className="text-[10px] text-muted">
                  Güncel
                </ZText>
              </View>
            </Card>
          </MotionCard>

          {/* Finansal Özet Card */}
          <MotionCard index={2}>
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-2 overflow-hidden relative">
              <SpecularHighlight tintColor="rgba(52, 211, 153, 0.30)" />
              <View className="flex-row items-center justify-between">
                <ZText weight="bold" className="text-sm text-foreground">
                  Finansal Özet
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted">
                  {period}
                </ZText>
              </View>
              <View className="flex-row items-end justify-between">
                <View className="gap-0.5">
                  <CurrencyText
                    amountMinor={remainingMinor}
                    currency="TRY"
                    weight="extrabold"
                    style={{ fontSize: 24 }}
                    className="text-foreground"
                  />
                  <ZText weight="semibold" className="text-[11px] text-primary">
                    {monthlyBudgetMinor > 0 ? 'Kalan Bütçe Kapasiten' : 'Önce yukarıdan bütçe hedefi seç'}
                  </ZText>
                </View>
                <View className="flex-row items-end gap-1.5 pb-1">
                  {(totalSpentMinor > 0 ? [14, 22, 18, 28, 36] : [8, 8, 8, 8, 8]).map((h, i) => (
                    <View
                      key={i}
                      style={{
                        width: 7,
                        height: h,
                        borderRadius: 4,
                        backgroundColor: i === 4 ? '#10B981' : 'rgba(16, 185, 129, 0.38)',
                      }}
                    />
                  ))}
                </View>
              </View>
            </Card>
          </MotionCard>

          {/* Zelro AI — Dynamic 3 Smart Recommendations */}
          <MotionCard index={3}>
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-3 overflow-hidden relative">
              <SpecularHighlight tintColor="rgba(52, 211, 153, 0.45)" />
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5">
                  <LinearGradient
                    colors={['#34D399', '#059669']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      shadowColor: '#10B981',
                      shadowOpacity: 0.4,
                      shadowRadius: 8,
                    }}
                  >
                    <Sparkles size={16} color="#03150E" strokeWidth={2.4} />
                  </LinearGradient>
                  <View>
                    <ZText weight="extrabold" className="text-sm text-foreground">
                      Zelro AI
                    </ZText>
                    <ZText weight="medium" className="text-[11px] text-muted">
                      Kişisel özet ve akıllı öneriler:
                    </ZText>
                  </View>
                </View>

                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    triggerLightHaptic();
                    router.push('/ai');
                  }}
                >
                  <Sparkles size={13} color="#03150E" />
                  <Button.Label>AI Asistana Sor</Button.Label>
                </Button>
              </View>

              <View className="gap-2">
                {[
                  {
                    id: 'ai-budget',
                    icon: <TrendingDown size={15} color="#10B981" />,
                    text: topCategory
                      ? `${topCategory.categoryName} harcamaları toplamın %${topCategory.sharePercent}'i — %15 kısarak ${formatMinorUnits(topSaveMinor, 'TRY', 'tr-TR')} tasarruf edebilirsin.`
                      : 'İlk harcamanı girdiğinde kategori tasarruf analizi burada başlar.',
                    onPress: () => {
                      triggerLightHaptic();
                      openSheet(
                        groups.length === 0
                          ? { type: 'create-group' }
                          : { type: 'add-expense' },
                      );
                    },
                  },
                  {
                    id: 'ai-route',
                    icon: <MapIcon size={15} color="#10B981" />,
                    text: featuredGroup
                      ? `${featuredGroup.name} için ${featuredStopsCount} duraklı rota hazır — ortak bütçeni ve durakları tek tıkla yönet.`
                      : 'İlk tatil veya arkadaş grubunu kurup ortak bütçeni yönetmeye başla.',
                    onPress: () => {
                      triggerLightHaptic();
                      if (featuredGroup) {
                        router.push({ pathname: '/group/[id]', params: { id: featuredGroup.id } });
                      } else {
                        openSheet({ type: 'create-group', defaultType: 'trip' });
                      }
                    },
                  },
                  {
                    id: 'ai-explore',
                    icon: <Compass size={15} color="#10B981" />,
                    text:
                      places.length > 0
                        ? `Keşif haritanda ${places.length} kayıtlı mekan var — yakındaki popüler durakları rotana ekle.`
                        : 'Keşif haritan henüz boş — ilk gideceğin mekanı haritaya pinle.',
                    onPress: () => {
                      triggerLightHaptic();
                      router.push('/(tabs)/explore');
                    },
                  },
                ].map((rec) => (
                  <Pressable
                    key={rec.id}
                    onPress={rec.onPress}
                    className="flex-row items-center gap-3 rounded-2xl bg-surface-secondary/80 border border-border px-3.5 py-3"
                  >
                    <View className="h-7 w-7 rounded-full bg-accent-soft items-center justify-center">
                      {rec.icon}
                    </View>
                    <ZText weight="medium" className="text-xs text-foreground flex-1 leading-4">
                      {rec.text}
                    </ZText>
                    <ChevronRight size={15} color="#64748B" />
                  </Pressable>
                ))}
              </View>
            </Card>
          </MotionCard>

          {/* Zam Radarı & Kur Kalkanı */}
          <MotionCard index={4}>
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-3 overflow-hidden relative">
              <SpecularHighlight tintColor="rgba(245, 158, 11, 0.32)" />
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <View className="h-7 w-7 rounded-xl bg-amber-500/15 items-center justify-center">
                    <ShieldCheck size={14} color="#F59E0B" />
                  </View>
                  <View>
                    <ZText weight="bold" className="text-sm text-foreground">
                      Abonelik &amp; Kur Kalkanı
                    </ZText>
                    <ZText weight="medium" className="text-[10px] text-muted">
                      Aktif aboneliklerin ve güncel değer koruma kurları
                    </ZText>
                  </View>
                </View>
              </View>

              {subscriptions.length === 0 ? (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setTab('subs');
                    setSubFormOpen(true);
                  }}
                  className="rounded-2xl bg-surface-secondary border border-border px-3.5 py-3 flex-row items-center justify-between"
                >
                  <ZText weight="medium" className="text-xs text-muted flex-1 pr-2">
                    Abonelik eklediğinde yenileme ve fiyat artışı takibi burada görünür.
                  </ZText>
                  <ZText weight="bold" className="text-xs text-primary">
                    + Ekle
                  </ZText>
                </Pressable>
              ) : (
                <View className="gap-2">
                  {subscriptions.map((sub) => (
                    <View
                      key={`radar-${sub.id}`}
                      className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3 py-2"
                    >
                      <View>
                        <ZText weight="bold" className="text-xs text-foreground">
                          {sub.name}
                        </ZText>
                        <ZText weight="medium" tabular className="text-[10px] text-muted">
                          Yenileme: {sub.dueLabel}
                        </ZText>
                      </View>
                      <CurrencyText
                        amountMinor={sub.amountMinor}
                        currency={sub.currency}
                        weight="bold"
                        className="text-xs text-primary"
                      />
                    </View>
                  ))}
                </View>
              )}

              <View className="flex-row gap-2">
                {[
                  { label: 'USD/TRY', val: '₺42,67' },
                  { label: 'EUR/TRY', val: '₺47,23' },
                  { label: 'Gram Altın', val: '₺5.628' },
                ].map((fx) => (
                  <Pressable
                    key={fx.label}
                    onPress={() => {
                      triggerLightHaptic();
                      showToast(`Ortak kasa bakiyesi ${fx.label} kuruna endekslendi`, 'info');
                    }}
                    className="flex-1 rounded-xl bg-surface-secondary border border-border p-2.5 items-center gap-0.5"
                  >
                    <ZText weight="medium" className="text-[10px] text-muted">
                      {fx.label}
                    </ZText>
                    <ZText weight="bold" tabular className="text-xs text-primary">
                      {fx.val}
                    </ZText>
                  </Pressable>
                ))}
              </View>
            </Card>
          </MotionCard>

          {/* En Çok Harcadığın Kategori + Progress Bars */}
          <MotionCard index={5}>
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-3 overflow-hidden relative">
              <SpecularHighlight />
              <View className="flex-row items-center justify-between">
                <ZText weight="bold" className="text-sm text-foreground">
                  Kategori Dağılımı
                </ZText>
                {topSlice ? (
                  <ZText weight="bold" className="text-[11px] text-primary">
                    En Yüksek: {topSlice.categoryName}
                  </ZText>
                ) : null}
              </View>
              {categorySlices.length === 0 ? (
                <ZText weight="medium" className="text-xs text-muted">
                  Harcama eklendikçe kategori bazlı oranlar burada gösterilir.
                </ZText>
              ) : (
                categorySlices.map((slice, idx) => {
                  const barColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length]!;
                  return (
                    <View key={slice.categoryName} className="gap-1.5">
                      <View className="flex-row items-center justify-between">
                        <ZText weight="semibold" className="text-xs text-foreground">
                          {slice.categoryName}
                        </ZText>
                        <ZText weight="bold" tabular className="text-xs text-muted">
                          %{slice.sharePercent} ·{' '}
                          {formatMinorUnits(slice.amountMinor, 'TRY', 'tr-TR')}
                        </ZText>
                      </View>
                      <View
                        className="bg-surface-secondary"
                        style={{ height: 8, borderRadius: 999, overflow: 'hidden' }}
                      >
                        <View
                          style={{
                            width: `${Math.max(8, slice.sharePercent)}%`,
                            backgroundColor: barColor,
                            height: 8,
                            borderRadius: 999,
                          }}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </Card>
          </MotionCard>

          {/* Akıllı Öneri */}
          <MotionCard index={6}>
            <Alert status="success" className="rounded-3xl p-4">
              <Alert.Indicator>
                <Sparkles size={18} color="#10B981" />
              </Alert.Indicator>
              <Alert.Content>
                <Alert.Title>Akıllı Öneri</Alert.Title>
                <Alert.Description>
                  {topSlice
                    ? `Bu dönem en yüksek harcama ${topSlice.categoryName} (%${topSlice.sharePercent}). Fiş taramada kişisel kalemleri ayırarak ortak bütçeni %15 rahatlatabilirsin.`
                    : 'Harcama ekledikçe akıllı bütçe önerileri burada görünür.'}
                </Alert.Description>
              </Alert.Content>
            </Alert>
          </MotionCard>
        </View>
      ) : null}

      {tab === 'goals' ? <SavingsGoalsSection /> : null}

      {tab === 'assets' ? (
        <View className="gap-4">
          <Card className="bg-surface border border-border rounded-3xl p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <View>
                <ZText weight="medium" className="text-xs text-muted">
                  Net Grup Bakiyen
                </ZText>
                <AnimatedNumber
                  value={effectiveNetWorthMinor}
                  format={(v) => formatMinorUnits(Math.round(v), 'TRY', 'tr-TR')}
                  fontSize={28}
                />
              </View>
              <Chip variant="soft" color="success" size="sm" className="self-center">
                <TrendingUp size={12} color="#10B981" />
                <Chip.Label>
                  {effectiveNetWorthMinor === 0 ? 'Denk' : `${groups.length} grup`}
                </Chip.Label>
              </Chip>
            </View>

            <View className="items-center py-2">
              <SparklineAreaChart
                values={assetTrendValues}
                width={320}
                height={110}
                strokeColor="#10B981"
                gradientTopColor="#10B981"
              />
            </View>

            <View className="flex-row gap-1.5 bg-surface-secondary rounded-2xl p-1">
              {(['1G', '1H', '1A', '1Y', 'Tümü'] as RangeKey[]).map((item) => {
                const active = range === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => {
                      triggerLightHaptic();
                      setRange(item);
                    }}
                    className={`flex-1 items-center py-2 rounded-xl ${
                      active ? 'bg-surface border border-border' : ''
                    }`}
                  >
                    <ZText
                      weight={active ? 'bold' : 'medium'}
                      className={`text-xs ${active ? 'text-primary' : 'text-muted'}`}
                    >
                      {item}
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <View className="flex-row gap-2.5">
            {[
              { code: 'USD', rate: '₺42,67', change: '+0,12%', color: 'text-primary' },
              { code: 'EUR', rate: '₺47,23', change: '-0,08%', color: 'text-danger' },
              { code: 'Altın', rate: '₺5.628', change: '+0,45%', color: 'text-primary' },
            ].map((asset) => (
              <Card
                key={asset.code}
                className="flex-1 bg-surface border border-border rounded-2xl p-3 gap-1"
              >
                <View className="flex-row items-center gap-1">
                  <Coins size={12} color="#F59E0B" />
                  <ZText weight="bold" className="text-xs text-muted">
                    {asset.code}
                  </ZText>
                </View>
                <ZText weight="extrabold" tabular className="text-sm text-foreground">
                  {asset.rate}
                </ZText>
                <ZText weight="bold" tabular className={`text-[11px] ${asset.color}`}>
                  {asset.change}
                </ZText>
              </Card>
            ))}
          </View>
        </View>
      ) : null}

      {tab === 'subs' ? (
        <View className="gap-3.5">
          {/* Monthly + Yearly Dual Summary Hero */}
          <View className="flex-row gap-2.5">
            <Card className="flex-1 bg-surface border border-border rounded-3xl p-4 gap-1">
              <ZText weight="medium" className="text-[10px] text-muted uppercase">
                Aylık Toplam ({subTotals.activeCount})
              </ZText>
              <ZText weight="extrabold" tabular className="text-xl text-foreground">
                {formatMinorUnits(subTotals.monthlyTotalMinor, 'TRY', 'tr-TR')}
              </ZText>
            </Card>
            <Card className="flex-1 bg-surface border border-border rounded-3xl p-4 gap-1">
              <ZText weight="medium" className="text-[10px] text-muted uppercase">
                Yıllık Toplam
              </ZText>
              <ZText weight="extrabold" tabular style={{ fontSize: 20, color: '#10B981' }}>
                {formatMinorUnits(subTotals.yearlyTotalMinor, 'TRY', 'tr-TR')}
              </ZText>
            </Card>
          </View>

          <View className="flex-row items-center justify-between">
            <ZText weight="extrabold" className="text-sm text-foreground">
              Akıllı Abonelik Merkezi
            </ZText>
            <Button
              variant="primary"
              size="sm"
              onPress={() => {
                triggerLightHaptic();
                setSubFormOpen((v) => !v);
              }}
            >
              <Plus size={14} color="#03150E" />
              <Button.Label>Abonelik Ekle</Button.Label>
            </Button>
          </View>

          {/* Unused Subscription Potential Savings Alert */}
          {subTotals.unusedCount > 0 ? (
            <View
              className="rounded-3xl border p-3.5 flex-row items-center gap-3"
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.10)',
                borderColor: 'rgba(245, 158, 11, 0.35)',
              }}
            >
              <AlertTriangle size={18} color="#F59E0B" />
              <View className="flex-1">
                <ZText weight="extrabold" className="text-xs text-foreground">
                  Kullanılmayan {subTotals.unusedCount} Abonelik Uyarısı
                </ZText>
                <ZText weight="medium" className="text-[11px] text-muted mt-0.5">
                  İptal edersen yılda{' '}
                  {formatMinorUnits(subTotals.potentialYearlySavingsMinor, 'TRY', 'tr-TR')}{' '}
                  tasarruf edebilirsin.
                </ZText>
              </View>
            </View>
          ) : null}

          {subFormOpen ? (
            <Card className="bg-surface border border-primary/40 rounded-3xl p-4 gap-2.5">
              <ZText weight="bold" className="text-sm text-foreground">
                Yeni Abonelik Takibi
              </ZText>
              <InputGroup>
                <InputGroup.Input
                  value={subName}
                  onChangeText={setSubName}
                  placeholder="Abonelik adı (Örn: Spotify Duo, YouTube Premium)"
                />
              </InputGroup>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-1.5">
                  {SUB_CATEGORIES.map((c) => {
                    const active = subCategory === c.key;
                    return (
                      <Pressable
                        key={`sc-${c.key}`}
                        onPress={() => setSubCategory(c.key)}
                        className="px-3 py-1 rounded-full border"
                        style={{
                          backgroundColor: active ? c.color : 'rgba(148,163,184,0.08)',
                          borderColor: active ? c.color : 'rgba(148,163,184,0.20)',
                        }}
                      >
                        <ZText
                          weight="bold"
                          style={{ fontSize: 11, color: active ? '#03150E' : '#94A3B8' }}
                        >
                          {c.label}
                        </ZText>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View className="flex-row gap-2">
                <View style={{ width: 110 }}>
                  <InputGroup>
                    <InputGroup.Prefix isDecorative>
                      <ZText weight="bold" className="text-xs text-primary">
                        ₺
                      </ZText>
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      value={subAmountInput}
                      onChangeText={setSubAmountInput}
                      keyboardType="decimal-pad"
                      placeholder="119"
                    />
                  </InputGroup>
                </View>
                <View style={{ width: 82 }}>
                  <InputGroup>
                    <InputGroup.Input
                      value={subDayInput}
                      onChangeText={(txt) => {
                        setSubDayInput(txt);
                        const d = txt.replace(/[^0-9]/g, '');
                        if (d) setSubDueLabel(`Her ayın ${d}’i`);
                      }}
                      keyboardType="number-pad"
                      placeholder="Gün"
                    />
                  </InputGroup>
                </View>
                <View className="flex-1 flex-row gap-1">
                  {(['monthly', 'yearly'] as const).map((cyc) => {
                    const active = subCycle === cyc;
                    return (
                      <Pressable
                        key={cyc}
                        onPress={() => setSubCycle(cyc)}
                        className="flex-1 items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: active ? '#10B981' : 'rgba(148,163,184,0.08)',
                          borderColor: active ? '#10B981' : 'rgba(148,163,184,0.20)',
                        }}
                      >
                        <ZText
                          weight="bold"
                          style={{ fontSize: 11, color: active ? '#03150E' : '#94A3B8' }}
                        >
                          {cyc === 'monthly' ? 'Aylık' : 'Yıllık'}
                        </ZText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <InputGroup>
                <InputGroup.Input
                  value={subDueLabel}
                  onChangeText={setSubDueLabel}
                  placeholder="Yenileme açıklaması (Örn: Her ayın 15’i)"
                />
              </InputGroup>

              <Button variant="primary" size="md" onPress={handleAddSub}>
                <Button.Label>Aboneliği Kaydet</Button.Label>
              </Button>
            </Card>
          ) : null}

          {/* Interactive Renewal Calendar */}
          {subscriptions.length > 0 ? (
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-2.5">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Calendar size={14} color="#10B981" />
                  <ZText weight="bold" className="text-xs text-foreground">
                    Yenileme Takvimi
                  </ZText>
                </View>
                {selectedCalDay != null ? (
                  <Pressable onPress={() => setSelectedCalDay(null)}>
                    <ZText weight="bold" style={{ fontSize: 11, color: '#10B981' }}>
                      Filtreyi Temizle (Gün {selectedCalDay})
                    </ZText>
                  </Pressable>
                ) : (
                  <ZText weight="medium" className="text-[10px] text-muted">
                    Güne dokunarak filtrele
                  </ZText>
                )}
              </View>
              <View className="flex-row flex-wrap gap-1">
                {Array.from({ length: 31 }, (_, idx) => idx + 1).map((day) => {
                  const hasRenewal = renewalDaysSet.has(day);
                  const active = selectedCalDay === day;
                  return (
                    <Pressable
                      key={`cal-${day}`}
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedCalDay(active ? null : day);
                      }}
                      style={{
                        width: '13%',
                        minWidth: 36,
                        height: 30,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active
                          ? '#10B981'
                          : hasRenewal
                            ? 'rgba(16, 185, 129, 0.16)'
                            : 'rgba(148, 163, 184, 0.06)',
                        borderWidth: 1,
                        borderColor: active
                          ? '#10B981'
                          : hasRenewal
                            ? 'rgba(16, 185, 129, 0.35)'
                            : 'transparent',
                      }}
                    >
                      <ZText
                        weight={hasRenewal || active ? 'extrabold' : 'medium'}
                        style={{
                          fontSize: 10,
                          color: active ? '#03150E' : hasRenewal ? '#10B981' : '#94A3B8',
                        }}
                      >
                        {day}
                      </ZText>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ) : null}

          {/* Category Analysis Bars */}
          {subCategoryBreakdown.length > 0 ? (
            <Card className="bg-surface border border-border rounded-3xl p-4 gap-2.5">
              <ZText weight="bold" className="text-xs text-foreground">
                Kategori Bazlı Abonelik Analizi
              </ZText>
              {subCategoryBreakdown.map((item) => (
                <View key={`subcat-${item.key}`} className="gap-1">
                  <View className="flex-row items-center justify-between">
                    <ZText weight="semibold" className="text-[11px] text-foreground">
                      {item.label}
                    </ZText>
                    <ZText weight="bold" tabular className="text-[11px] text-muted">
                      %{item.share} · {formatMinorUnits(item.amountMinor, 'TRY', 'tr-TR')}/ay
                    </ZText>
                  </View>
                  <View
                    style={{
                      height: 6,
                      borderRadius: 999,
                      backgroundColor: 'rgba(148,163,184,0.12)',
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: `${Math.max(6, item.share)}%`,
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: item.color,
                      }}
                    />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {displayedSubscriptions.length === 0 ? (
            <EmptyStateCard
              variant="archive"
              title={
                selectedCalDay != null
                  ? `Ayın ${selectedCalDay}’inde yenileme yok`
                  : 'Henüz kayıtlı abonelik yok'
              }
              description="Düzenli dijital veya sabit ödemelerini ekleyip yenileme takvimi, zam geçmişi ve kullanılmayan abonelik uyarılarını gör."
              actionLabel={selectedCalDay != null ? 'Tümünü Göster' : 'İlk Aboneliği Ekle'}
              onAction={() => {
                if (selectedCalDay != null) {
                  setSelectedCalDay(null);
                } else {
                  setSubFormOpen(true);
                }
              }}
            />
          ) : (
            <View className="gap-2.5">
              {displayedSubscriptions.map((sub) => {
                const catMeta =
                  SUB_CATEGORIES.find((c) => c.key === (sub.category ?? 'other')) ??
                  SUB_CATEGORIES[4]!;
                const isPriceEditing = editingPriceSubId === sub.id;

                return (
                  <Card
                    key={sub.id}
                    className="bg-surface border border-border rounded-3xl p-4 gap-2.5"
                  >
                    <View className="flex-row items-center justify-between gap-2.5">
                      <View className="flex-row items-center gap-2.5 flex-1">
                        <MerchantIcon merchantKey={sub.merchantKey} size={40} />
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5">
                            <ZText weight="bold" className="text-sm text-foreground" numberOfLines={1}>
                              {sub.name}
                            </ZText>
                            <View
                              className="rounded-full px-2 py-0.5"
                              style={{ backgroundColor: `${catMeta.color}22` }}
                            >
                              <ZText
                                weight="extrabold"
                                style={{ fontSize: 9, color: catMeta.color }}
                              >
                                {catMeta.label}
                              </ZText>
                            </View>
                          </View>
                          <ZText weight="medium" className="text-[11px] text-muted mt-0.5">
                            {sub.dueLabel} ·{' '}
                            {sub.billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'}
                          </ZText>
                        </View>
                      </View>

                      <View className="items-end gap-1">
                        <CurrencyText
                          amountMinor={sub.amountMinor}
                          currency={sub.currency}
                          weight="extrabold"
                          className="text-sm text-foreground"
                        />
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            toggleSubscriptionReminder(sub.id);
                          }}
                          className="h-7 w-7 rounded-xl bg-surface-secondary border border-border items-center justify-center"
                        >
                          {sub.reminderEnabled ? (
                            <Bell size={13} color="#10B981" />
                          ) : (
                            <BellOff size={13} color="#8B93A7" />
                          )}
                        </Pressable>
                      </View>
                    </View>

                    {/* Price Change History Pills */}
                    {sub.priceHistory && sub.priceHistory.length > 1 ? (
                      <View className="flex-row flex-wrap items-center gap-1.5">
                        <ZText weight="bold" className="text-[10px] text-muted">
                          Zam Geçmişi:
                        </ZText>
                        {sub.priceHistory.map((ph, idx) => (
                          <View
                            key={`${sub.id}-ph-${idx}`}
                            className="rounded-full bg-surface-secondary border border-border px-2 py-0.5"
                          >
                            <ZText weight="semibold" className="text-[10px] text-foreground">
                              {ph.dateLabel}: {formatMinorUnits(ph.amountMinor, sub.currency, 'tr-TR')}
                            </ZText>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {/* Actions Row: Kullanılmıyor Toggle | Fiyat Güncelle | Sil */}
                    <View className="flex-row items-center justify-between gap-1.5 pt-1 border-t border-border">
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          toggleSubscriptionUnused(sub.id);
                        }}
                        className="rounded-full px-2.5 py-1 border"
                        style={{
                          backgroundColor: sub.unusedFlag
                            ? 'rgba(245, 158, 11, 0.16)'
                            : 'rgba(148, 163, 184, 0.08)',
                          borderColor: sub.unusedFlag
                            ? 'rgba(245, 158, 11, 0.45)'
                            : 'rgba(148, 163, 184, 0.20)',
                        }}
                      >
                        <ZText
                          weight="bold"
                          style={{
                            fontSize: 10,
                            color: sub.unusedFlag ? '#F59E0B' : '#94A3B8',
                          }}
                        >
                          {sub.unusedFlag ? 'Kullanılmıyor ✓' : 'Kullanılmıyor İşaretle'}
                        </ZText>
                      </Pressable>

                      <View className="flex-row items-center gap-1.5">
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            setEditingPriceSubId(isPriceEditing ? null : sub.id);
                            setPriceRaiseInput(String(Math.round(sub.amountMinor / 100)));
                          }}
                          className="rounded-full px-2.5 py-1 bg-surface-secondary border border-border"
                        >
                          <ZText weight="bold" className="text-[10px] text-primary">
                            Fiyat Güncelle
                          </ZText>
                        </Pressable>

                        <Pressable
                          onPress={() => {
                            triggerWarningHaptic();
                            deleteSubscription(sub.id);
                            showToast(`${sub.name} kaldırıldı`, 'info');
                          }}
                          accessibilityLabel="Aboneliği Sil"
                          className="h-7 w-7 rounded-full bg-surface-secondary border border-border items-center justify-center"
                        >
                          <Trash2 size={12} color="#FB7185" />
                        </Pressable>
                      </View>
                    </View>

                    {isPriceEditing ? (
                      <View className="flex-row items-center gap-2 pt-1">
                        <View className="flex-1">
                          <InputGroup>
                            <InputGroup.Prefix isDecorative>
                              <ZText weight="bold" className="text-xs text-primary">
                                ₺
                              </ZText>
                            </InputGroup.Prefix>
                            <InputGroup.Input
                              value={priceRaiseInput}
                              onChangeText={setPriceRaiseInput}
                              keyboardType="decimal-pad"
                              placeholder="Yeni fiyat"
                            />
                          </InputGroup>
                        </View>
                        <Button
                          variant="primary"
                          size="sm"
                          onPress={() => {
                            const num = Number(priceRaiseInput.replace(',', '.')) || 0;
                            if (num <= 0) return;
                            updateSubscriptionPrice(sub.id, Math.round(num * 100));
                            setEditingPriceSubId(null);
                            triggerSuccessHaptic();
                            showToast(`${sub.name} fiyatı güncellendi`, 'success');
                          }}
                        >
                          <Button.Label>Kaydet</Button.Label>
                        </Button>
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {tab === 'audit' ? (
        <View className="pt-1">
          {audits.length === 0 ? (
            <EmptyStateCard
              variant="archive"
              title="Henüz denetim kaydı yok"
              description="Grup oluşturma, harcama ekleme ve hesaplaşma adımları şeffaflık için burada listelenir."
            />
          ) : (
            audits.map((entry, idx) => (
              <MotionCard key={entry.id} index={idx}>
                <AuditFeedItem
                  entry={entry}
                  isLast={idx === audits.length - 1}
                />
              </MotionCard>
            ))
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}
