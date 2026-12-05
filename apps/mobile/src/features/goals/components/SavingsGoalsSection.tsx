import { formatMinorUnits } from '@zelro/shared';
import { Button, Card, Chip, InputGroup } from 'heroui-native';
import {
  Calendar,
  Coins,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { EmptyStateCard } from '@/components/ui/EmptyStateCard';
import { ZText } from '@/components/ui/ZText';
import {
  computeMonthlySavingRecommendationMinor,
  useDemoWorkspaceStore,
  type SavingsGoalCategory,
} from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

const GOAL_TEMPLATES: Array<{
  id: string;
  title: string;
  targetTl: number;
  months: number;
  category: SavingsGoalCategory;
}> = [
  { id: 'tpl-holiday', title: 'Tatil Fonu', targetTl: 30000, months: 6, category: 'travel' },
  { id: 'tpl-phone', title: 'Yeni Telefon', targetTl: 50000, months: 10, category: 'tech' },
  { id: 'tpl-emerg', title: 'Acil Durum Fonu', targetTl: 100000, months: 12, category: 'emergency' },
];

const CATEGORY_OPTIONS: Array<{ key: SavingsGoalCategory; label: string }> = [
  { key: 'travel', label: 'Tatil' },
  { key: 'tech', label: 'Teknoloji' },
  { key: 'emergency', label: 'Acil Fon' },
  { key: 'home', label: 'Ev' },
  { key: 'custom', label: 'Özel' },
];

const MONTH_OPTIONS = [3, 6, 12, 18] as const;
const TOPUP_PRESETS_TL = [250, 500, 1000, 2500] as const;

export function SavingsGoalsSection() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    savingsGoals,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    showToast,
  } = useDemoWorkspaceStore();

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [months, setMonths] = useState<number>(6);
  const [category, setCategory] = useState<SavingsGoalCategory>('travel');
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [customTopupInput, setCustomTopupInput] = useState('');

  const totals = useMemo(() => {
    const savedMinor = savingsGoals.reduce((s, g) => s + g.savedMinor, 0);
    const targetMinor = savingsGoals.reduce((s, g) => s + g.targetMinor, 0);
    const monthlySumMinor = savingsGoals.reduce(
      (s, g) => s + computeMonthlySavingRecommendationMinor(g),
      0,
    );
    return { savedMinor, targetMinor, monthlySumMinor };
  }, [savingsGoals]);

  const handleCreateGoal = () => {
    const cleanTitle = title.trim();
    const num = Number(targetInput.replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
    const targetMinor = Math.round(num * 100);
    if (!cleanTitle || targetMinor < 10_000) {
      showToast('Hedef adı ve en az ₺100 tutar gir', 'warning');
      return;
    }
    const created = addSavingsGoal({
      title: cleanTitle,
      targetMinor,
      monthsRemaining: months,
      category,
    });
    setExpandedGoalId(created.id);
    setTitle('');
    setTargetInput('');
    setCreatorOpen(false);
    triggerSuccessHaptic();
    showToast(`${created.title} hedefi oluşturuldu!`, 'success');
  };

  const renderCategoryIcon = (cat: SavingsGoalCategory, color: string) => {
    switch (cat) {
      case 'tech':
        return <Smartphone size={15} color={color} />;
      case 'emergency':
        return <ShieldCheck size={15} color={color} />;
      case 'travel':
        return <Sparkles size={15} color={color} />;
      default:
        return <Target size={15} color={color} />;
    }
  };

  return (
    <View className="gap-3.5">
      {/* Summary Header Card */}
      <Card className="bg-surface border border-border rounded-3xl p-4 gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <ZText weight="medium" className="text-[11px] text-muted uppercase">
              Toplam Hedef Birikimi
            </ZText>
            <ZText weight="extrabold" tabular className="text-xl text-foreground mt-0.5">
              {formatMinorUnits(totals.savedMinor, 'TRY', 'tr-TR')}
              <ZText weight="semibold" className="text-xs text-muted">
                {' '}
                / {formatMinorUnits(totals.targetMinor, 'TRY', 'tr-TR')}
              </ZText>
            </ZText>
          </View>
          <Button
            variant="primary"
            size="sm"
            onPress={() => {
              triggerLightHaptic();
              setCreatorOpen((v) => !v);
            }}
          >
            <Plus size={14} color="#03150E" />
            <Button.Label>Yeni Hedef</Button.Label>
          </Button>
        </View>

        {totals.monthlySumMinor > 0 ? (
          <View
            className="rounded-2xl px-3 py-2 flex-row items-center justify-between border"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.08)',
              borderColor: 'rgba(16, 185, 129, 0.22)',
            }}
          >
            <View className="flex-row items-center gap-1.5">
              <Coins size={13} color="#10B981" />
              <ZText weight="semibold" className="text-[11px] text-foreground">
                Önerilen Toplam Aylık Birikim
              </ZText>
            </View>
            <ZText weight="extrabold" tabular style={{ fontSize: 12, color: '#10B981' }}>
              {formatMinorUnits(totals.monthlySumMinor, 'TRY', 'tr-TR')}/ay
            </ZText>
          </View>
        ) : null}
      </Card>

      {/* Expandable Goal Creator */}
      {creatorOpen ? (
        <Card className="bg-surface border border-primary/40 rounded-3xl p-4 gap-3">
          <ZText weight="extrabold" className="text-sm text-foreground">
            Akıllı Birikim Hedefi Kur
          </ZText>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-1.5">
              {GOAL_TEMPLATES.map((tpl) => (
                <Pressable
                  key={tpl.id}
                  onPress={() => {
                    triggerLightHaptic();
                    setTitle(tpl.title);
                    setTargetInput(String(tpl.targetTl));
                    setMonths(tpl.months);
                    setCategory(tpl.category);
                  }}
                  className="px-3 py-1.5 rounded-full bg-surface-secondary border border-border"
                >
                  <ZText weight="bold" className="text-[11px] text-primary">
                    {tpl.title} · ₺{tpl.targetTl.toLocaleString('tr-TR')}
                  </ZText>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <InputGroup>
            <InputGroup.Input
              value={title}
              onChangeText={setTitle}
              placeholder="Hedef adı (Örn: Tatil Fonu, Yeni Telefon)"
            />
          </InputGroup>

          <View className="flex-row gap-2">
            <View className="flex-1">
              <InputGroup>
                <InputGroup.Prefix isDecorative>
                  <ZText weight="bold" className="text-xs text-primary">
                    ₺
                  </ZText>
                </InputGroup.Prefix>
                <InputGroup.Input
                  value={targetInput}
                  onChangeText={setTargetInput}
                  keyboardType="decimal-pad"
                  placeholder="30000"
                />
              </InputGroup>
            </View>

            <View className="flex-row items-center gap-1">
              {MONTH_OPTIONS.map((m) => {
                const active = months === m;
                return (
                  <Pressable
                    key={`gm-${m}`}
                    onPress={() => {
                      triggerLightHaptic();
                      setMonths(m);
                    }}
                    className="px-2.5 py-2 rounded-xl border"
                    style={{
                      backgroundColor: active
                        ? '#10B981'
                        : isLight
                          ? '#FFFFFF'
                          : 'rgba(255,255,255,0.05)',
                      borderColor: active
                        ? '#10B981'
                        : isLight
                          ? 'rgba(15,23,42,0.10)'
                          : 'rgba(255,255,255,0.10)',
                    }}
                  >
                    <ZText
                      weight="bold"
                      style={{
                        fontSize: 11,
                        color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                      }}
                    >
                      {m} Ay
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-1.5">
              {CATEGORY_OPTIONS.map((c) => {
                const active = category === c.key;
                return (
                  <Pressable
                    key={`gc-${c.key}`}
                    onPress={() => setCategory(c.key)}
                    className="px-3 py-1 rounded-full border"
                    style={{
                      backgroundColor: active
                        ? '#10B981'
                        : isLight
                          ? '#FFFFFF'
                          : 'rgba(255,255,255,0.05)',
                      borderColor: active
                        ? '#10B981'
                        : isLight
                          ? 'rgba(15,23,42,0.10)'
                          : 'rgba(255,255,255,0.10)',
                    }}
                  >
                    <ZText
                      weight="bold"
                      style={{
                        fontSize: 11,
                        color: active ? '#03150E' : isLight ? '#0F172A' : '#E2E8F0',
                      }}
                    >
                      {c.label}
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Button variant="primary" size="md" onPress={handleCreateGoal}>
            <Button.Label>Hedefi Kaydet</Button.Label>
          </Button>
        </Card>
      ) : null}

      {/* Goals List */}
      {savingsGoals.length === 0 ? (
        <EmptyStateCard
          variant="archive"
          title="Henüz birikim hedefin yok"
          description="Tatil, yeni telefon veya acil durum fonu oluştur. Zelro aylık ayırman gereken tutarı senin yerine hesaplasın."
          actionLabel="İlk Hedefi Oluştur"
          onAction={() => setCreatorOpen(true)}
        />
      ) : (
        <View className="gap-3">
          {savingsGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.savedMinor / Math.max(1, goal.targetMinor)) * 100),
            );
            const monthlyRec = computeMonthlySavingRecommendationMinor(goal);
            const isExpanded = expandedGoalId === goal.id;

            return (
              <Card
                key={goal.id}
                className="bg-surface border border-border rounded-3xl p-4 gap-3"
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setExpandedGoalId(isExpanded ? null : goal.id);
                  }}
                  className="gap-2.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2.5 flex-1">
                      <View
                        className="h-9 w-9 rounded-2xl items-center justify-center"
                        style={{ backgroundColor: `${goal.accentColor}22` }}
                      >
                        {renderCategoryIcon(goal.category, goal.accentColor)}
                      </View>
                      <View className="flex-1">
                        <ZText weight="extrabold" className="text-sm text-foreground" numberOfLines={1}>
                          {goal.title}
                        </ZText>
                        <View className="flex-row items-center gap-1.5 mt-0.5">
                          <Calendar size={10} color="#94A3B8" />
                          <ZText weight="medium" className="text-[11px] text-muted">
                            Hedef: {goal.targetDateLabel} · {goal.monthsRemaining} ay
                          </ZText>
                        </View>
                      </View>
                    </View>

                    <Chip variant="soft" color={pct >= 100 ? 'success' : 'accent'} size="sm">
                      <Chip.Label>%{pct}</Chip.Label>
                    </Chip>
                  </View>

                  <View className="flex-row items-baseline justify-between">
                    <ZText weight="extrabold" tabular className="text-base text-foreground">
                      {formatMinorUnits(goal.savedMinor, 'TRY', 'tr-TR')}
                      <ZText weight="medium" className="text-xs text-muted">
                        {' '}
                        / {formatMinorUnits(goal.targetMinor, 'TRY', 'tr-TR')}
                      </ZText>
                    </ZText>
                    <ZText weight="bold" tabular style={{ fontSize: 11, color: '#10B981' }}>
                      {monthlyRec > 0
                        ? `Öneri: ${formatMinorUnits(monthlyRec, 'TRY', 'tr-TR')}/ay`
                        : 'Tamamlandı ✓'}
                    </ZText>
                  </View>

                  <View
                    className="h-2.5 rounded-full overflow-hidden"
                    style={{
                      backgroundColor: isLight
                        ? 'rgba(15,23,42,0.08)'
                        : 'rgba(255,255,255,0.08)',
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        backgroundColor: goal.accentColor,
                      }}
                    />
                  </View>
                </Pressable>

                {/* Quick Top-Up Pills */}
                <View className="flex-row flex-wrap items-center gap-1.5 pt-1">
                  {TOPUP_PRESETS_TL.map((tl) => (
                    <Pressable
                      key={`tp-${goal.id}-${tl}`}
                      onPress={() => {
                        triggerSuccessHaptic();
                        contributeToGoal(goal.id, tl * 100, `Hızlı birikim +₺${tl}`);
                        showToast(`${goal.title} hedefine +₺${tl} eklendi`, 'success');
                      }}
                      className="rounded-full px-3 py-1.5 border"
                      style={{
                        backgroundColor: 'rgba(16, 185, 129, 0.12)',
                        borderColor: 'rgba(16, 185, 129, 0.28)',
                      }}
                    >
                      <ZText weight="extrabold" style={{ fontSize: 11, color: '#10B981' }}>
                        +₺{tl.toLocaleString('tr-TR')}
                      </ZText>
                    </Pressable>
                  ))}

                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setExpandedGoalId(isExpanded ? null : goal.id);
                    }}
                    className="rounded-full px-3 py-1.5 bg-surface-secondary border border-border"
                  >
                    <ZText weight="bold" className="text-[11px] text-muted">
                      {isExpanded ? 'Gizle' : `Geçmiş (${goal.contributions.length})`}
                    </ZText>
                  </Pressable>
                </View>

                {isExpanded ? (
                  <View className="rounded-2xl bg-surface-secondary border border-border p-3 gap-2.5">
                    <View className="flex-row gap-2">
                      <View className="flex-1">
                        <InputGroup>
                          <InputGroup.Prefix isDecorative>
                            <ZText weight="bold" className="text-xs text-primary">
                              ₺
                            </ZText>
                          </InputGroup.Prefix>
                          <InputGroup.Input
                            value={customTopupInput}
                            onChangeText={setCustomTopupInput}
                            keyboardType="decimal-pad"
                            placeholder="Özel tutar"
                          />
                        </InputGroup>
                      </View>
                      <Button
                        variant="primary"
                        size="sm"
                        onPress={() => {
                          const num = Number(customTopupInput.replace(',', '.')) || 0;
                          if (num <= 0) return;
                          contributeToGoal(goal.id, Math.round(num * 100));
                          setCustomTopupInput('');
                          triggerSuccessHaptic();
                          showToast(`+₺${num} eklendi`, 'success');
                        }}
                      >
                        <Button.Label>Ekle</Button.Label>
                      </Button>
                    </View>

                    {goal.contributions.length > 0 ? (
                      <View className="gap-1.5">
                        {goal.contributions.slice(0, 5).map((c) => (
                          <View
                            key={c.id}
                            className="flex-row items-center justify-between py-1 border-b border-border"
                          >
                            <View>
                              <ZText weight="semibold" className="text-xs text-foreground">
                                {c.note ?? 'Birikim'}
                              </ZText>
                              <ZText weight="medium" className="text-[10px] text-muted">
                                {c.createdAtLabel}
                              </ZText>
                            </View>
                            <ZText weight="extrabold" tabular style={{ fontSize: 12, color: '#10B981' }}>
                              +{formatMinorUnits(c.amountMinor, 'TRY', 'tr-TR')}
                            </ZText>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <ZText weight="medium" className="text-[11px] text-muted">
                        Henüz birikim hareketi yok. Yukarıdan hızlı ekleme yapabilirsin.
                      </ZText>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => {
                        triggerWarningHaptic();
                        deleteSavingsGoal(goal.id);
                        showToast(`${goal.title} silindi`, 'info');
                      }}
                    >
                      <Trash2 size={13} color="#FB7185" />
                      <Button.Label>Hedefi Sil</Button.Label>
                    </Button>
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </View>
  );
}
