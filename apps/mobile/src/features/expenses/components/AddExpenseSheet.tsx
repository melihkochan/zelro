import { CURRENCY_METADATA, formatMinorUnits, splitEqually } from '@zelro/shared';
import { router } from 'expo-router';
import { Button, CloseButton, InputGroup, ListGroup, Separator } from 'heroui-native';
import {
  Calendar,
  Camera,
  Car,
  ChevronRight,
  FileText,
  MoreHorizontal,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

const EXPENSE_CATEGORIES = [
  {
    key: 'Yemek',
    storeCategory: 'Yemek',
    icon: (color: string) => <Utensils size={13} color={color} />,
  },
  {
    key: 'Ulaşım',
    storeCategory: 'Ulaşım',
    icon: (color: string) => <Car size={13} color={color} />,
  },
  {
    key: 'Market',
    storeCategory: 'Market',
    icon: (color: string) => <ShoppingBag size={13} color={color} />,
  },
  {
    key: 'Fatura',
    storeCategory: 'Fatura',
    icon: (color: string) => <FileText size={13} color={color} />,
  },
  {
    key: 'Diğer',
    storeCategory: 'Eğlence',
    icon: (color: string) => <MoreHorizontal size={13} color={color} />,
  },
] as const;

const QUICK_DATES = ['3 Aralık 2026', '2 Aralık 2026', '1 Aralık 2026'] as const;
const PRESET_AMOUNTS_TL = [150, 350, 750, 1200] as const;

export function AddExpenseSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    openSheet,
    currentUserId,
    groups,
    addExpense,
    showToast,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'add-expense';
  const defaultGroupId =
    (activeSheet?.type === 'add-expense' ? activeSheet.defaultGroupId : undefined) ??
    groups[0]?.id ??
    '';

  const [selectedGroupId, setSelectedGroupId] = useState(defaultGroupId);
  const [paidByUserId, setPaidByUserId] = useState(currentUserId);
  const [amountInput, setAmountInput] = useState('');
  const [title, setTitle] = useState('');
  const [categoryKey, setCategoryKey] = useState<string>('Yemek');
  const [dateIdx, setDateIdx] = useState(0);

  useEffect(() => {
    if (isOpen) {
      if (defaultGroupId) {
        setSelectedGroupId(defaultGroupId);
      }
      setPaidByUserId(currentUserId);
    }
  }, [isOpen, defaultGroupId, currentUserId]);

  const resolvedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) ?? groups[0],
    [groups, selectedGroupId],
  );

  const selectedCategoryDef =
    EXPENSE_CATEGORIES.find((c) => c.key === categoryKey) ?? EXPENSE_CATEGORIES[0];

  const activeCurrency = resolvedGroup?.currency ?? 'TRY';
  const currencyMeta = CURRENCY_METADATA[activeCurrency];
  const currencySymbol = currencyMeta?.symbol ?? '₺';
  const dynamicInputWidth = Math.min(
    200,
    Math.max(76, (amountInput || '0,00').length * 26 + 12),
  );

  const numericMajor = Number(amountInput.replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
  const amountMinor = Math.round(numericMajor * 100);

  const perPersonMinor = useMemo(() => {
    if (!resolvedGroup || amountMinor <= 0) return 0;
    const splits = splitEqually(
      amountMinor,
      resolvedGroup.members.map((m) => m.userId),
    );
    return splits[0]?.amountMinor ?? 0;
  }, [resolvedGroup, amountMinor]);

  if (!isOpen) return null;

  if (!resolvedGroup) {
    return (
      <AnimatedSheet visible={isOpen} onClose={closeSheet}>
        <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Harcama Ekle
          </ZText>
          <CloseButton onPress={closeSheet} />
        </View>
        <View className="rounded-2xl bg-surface-secondary border border-border p-4 items-center gap-2">
          <ZText weight="bold" className="text-sm text-foreground text-center">
            Henüz bir grubun yok
          </ZText>
          <ZText weight="medium" className="text-xs text-muted text-center leading-4">
            Ortak harcama ekleyebilmek için önce bir grup veya gezi alanı oluşturmalısın.
          </ZText>
        </View>
        <Button
          variant="primary"
          size="md"
          onPress={() => openSheet({ type: 'create-group' })}
        >
          <Button.Label>Yeni Grup Oluştur</Button.Label>
        </Button>
      </AnimatedSheet>
    );
  }

  const handleSubmit = () => {
    if (amountMinor <= 0) return;
    const cleanTitle = title.trim() || `${selectedCategoryDef.key} Harcaması`;
    addExpense({
      groupId: resolvedGroup.id,
      title: cleanTitle,
      amountMinor,
      categoryName: selectedCategoryDef.storeCategory,
      paidByUserId,
    });
    triggerSuccessHaptic();
    showToast(
      `${resolvedGroup.name} · ${formatMinorUnits(amountMinor, resolvedGroup.currency, 'tr-TR')} eklendi`,
      'success',
    );
    setTitle('');
    setAmountInput('');
  };

  const webOutlineReset: TextStyle =
    Platform.OS === 'web'
      ? ({ outlineStyle: 'none' } as unknown as TextStyle)
      : {};

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      {/* Minimalist Top Bar */}
      <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
        <View className="flex-row items-center gap-2.5">
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Harcama Ekle
          </ZText>
          <SpringPressable
            onPress={() => {
              triggerLightHaptic();
              closeSheet();
              router.push('/scan');
            }}
            className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
            style={{
              backgroundColor: isLight
                ? 'rgba(16, 185, 129, 0.12)'
                : 'rgba(16, 185, 129, 0.15)',
              borderWidth: 1,
              borderColor: isLight
                ? 'rgba(16, 185, 129, 0.28)'
                : 'rgba(52, 211, 153, 0.30)',
            }}
          >
            <Camera size={12} color="#10B981" />
            <ZText
              weight="bold"
              style={{ fontSize: 11, color: isLight ? '#047857' : '#34D399' }}
            >
              Fiş Tara
            </ZText>
          </SpringPressable>
        </View>

        <CloseButton onPress={closeSheet} />
      </View>

      {/* Borderless Centered Hero Amount (Revolut / Apple Wallet Style) */}
      <View className="items-center gap-2 py-0.5">
        <ZText weight="medium" className="text-[11px] text-muted text-center">
          Otomatik kuruş hassasiyetli bölüşüm
        </ZText>

        <View className="flex-row items-center justify-center">
          <ZText
            weight="extrabold"
            style={{ fontSize: 30, lineHeight: 40, color: '#10B981', marginRight: 4 }}
          >
            {currencySymbol}
          </ZText>
          <TextInput
            value={amountInput}
            onChangeText={setAmountInput}
            keyboardType="decimal-pad"
            placeholder="0,00"
            placeholderTextColor={isLight ? '#94A3B8' : '#475569'}
            style={[
              {
                width: dynamicInputWidth,
                fontSize: 40,
                lineHeight: 46,
                fontWeight: '800',
                fontFamily: 'PlusJakartaSans_800ExtraBold',
                fontVariant: ['tabular-nums'],
                color: isLight ? '#0F172A' : '#F8FAFC',
                padding: 0,
                textAlign: 'left',
              },
              webOutlineReset,
            ]}
          />
        </View>

        {/* Live Per-Person Split Pill */}
        <View
          className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
          style={{
            backgroundColor: isLight
              ? 'rgba(16, 185, 129, 0.10)'
              : 'rgba(16, 185, 129, 0.12)',
          }}
        >
          <Sparkles size={11} color="#10B981" />
          <ZText
            weight="semibold"
            tabular
            style={{ fontSize: 11, color: isLight ? '#047857' : '#6EE7B7' }}
          >
            {resolvedGroup.members.length} kişi ·{' '}
            {formatMinorUnits(perPersonMinor, resolvedGroup.currency, 'tr-TR')} / kişi
          </ZText>
        </View>

        {/* Hairline Preset Amount Pills */}
        <View className="flex-row gap-1.5 flex-wrap justify-center pt-0.5">
          {PRESET_AMOUNTS_TL.map((preset) => {
            const isPresetSelected = amountInput === String(preset);
            return (
              <SpringPressable
                key={preset}
                onPress={() => {
                  triggerLightHaptic();
                  setAmountInput(String(preset));
                }}
                className="rounded-full px-3 py-1"
                style={{
                  backgroundColor: isPresetSelected
                    ? isLight
                      ? 'rgba(16, 185, 129, 0.16)'
                      : 'rgba(16, 185, 129, 0.22)'
                    : 'transparent',
                  borderWidth: 1,
                  borderColor: isPresetSelected
                    ? '#10B981'
                    : isLight
                      ? 'rgba(15, 23, 42, 0.12)'
                      : 'rgba(148, 163, 184, 0.22)',
                }}
              >
                <ZText
                  weight={isPresetSelected ? 'bold' : 'semibold'}
                  tabular
                  style={{
                    fontSize: 11,
                    color: isPresetSelected
                      ? isLight
                        ? '#047857'
                        : '#34D399'
                      : isLight
                        ? '#475569'
                        : '#94A3B8',
                  }}
                >
                  {currencySymbol}
                  {preset}
                </ZText>
              </SpringPressable>
            );
          })}
        </View>
      </View>

      {/* Slim Horizontal Category Pills (Zero Clipping) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
        <View className="flex-row gap-1.5 px-1">
          {EXPENSE_CATEGORIES.map((cat) => {
            const active = cat.key === categoryKey;
            return (
              <Pressable
                key={cat.key}
                onPress={() => {
                  triggerLightHaptic();
                  setCategoryKey(cat.key);
                }}
                className="flex-row items-center gap-1.5 rounded-full py-1.5 px-3"
                style={{
                  backgroundColor: active
                    ? '#10B981'
                    : isLight
                      ? 'rgba(15, 23, 42, 0.05)'
                      : 'rgba(255, 255, 255, 0.06)',
                  borderWidth: 1,
                  borderColor: active
                    ? '#34D399'
                    : isLight
                      ? 'rgba(15, 23, 42, 0.10)'
                      : 'rgba(255, 255, 255, 0.10)',
                }}
              >
                {cat.icon(active ? '#03150E' : isLight ? '#475569' : '#94A3B8')}
                <ZText
                  weight={active ? 'bold' : 'semibold'}
                  style={{
                    fontSize: 12,
                    color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                  }}
                >
                  {cat.key}
                </ZText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Unified iOS Inset-Grouped Form Card (HeroUI ListGroup) */}
      <ListGroup
        variant="secondary"
        className="rounded-2xl bg-surface-secondary border border-border overflow-hidden"
      >
        {/* Row 1: Group Pill Selector */}
        <View className="px-3.5 py-2.5 flex-row items-center gap-2.5">
          <ZText weight="semibold" className="text-xs text-muted">
            Grup
          </ZText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
            <View className="flex-row items-center gap-1.5">
              {groups.map((g) => {
                const selected = g.id === resolvedGroup.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      triggerLightHaptic();
                      setSelectedGroupId(g.id);
                    }}
                    className="rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: selected
                        ? '#10B981'
                        : isLight
                          ? 'rgba(15, 23, 42, 0.06)'
                          : 'rgba(255, 255, 255, 0.07)',
                    }}
                  >
                    <ZText
                      weight={selected ? 'bold' : 'semibold'}
                      style={{
                        fontSize: 11,
                        color: selected ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                      }}
                    >
                      {g.name}
                    </ZText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <Separator className="mx-3.5" />

        {/* Row 2: Optional Description via HeroUI InputGroup */}
        <View className="px-2 py-0.5">
          <InputGroup>
            <InputGroup.Prefix isDecorative>
              <FileText size={14} color="#64748B" />
            </InputGroup.Prefix>
            <InputGroup.Input
              value={title}
              onChangeText={setTitle}
              placeholder="Örn: Otel, Akşam yemeği, Market, Yakıt..."
              className="bg-transparent border-0 text-xs"
            />
          </InputGroup>
        </View>

        <Separator className="mx-3.5" />

        {resolvedGroup.members.length > 1 ? (
          <>
            <View className="px-3.5 py-2.5 flex-row items-center gap-2.5">
              <ZText weight="semibold" className="text-xs text-muted">
                Ödeyen
              </ZText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  {resolvedGroup.members.map((m) => {
                    const isPayer = m.userId === paidByUserId;
                    return (
                      <Pressable
                        key={`payer-${m.userId}`}
                        onPress={() => {
                          triggerLightHaptic();
                          setPaidByUserId(m.userId);
                        }}
                        className="rounded-full px-2.5 py-1"
                        style={{
                          backgroundColor: isPayer
                            ? '#10B981'
                            : isLight
                              ? 'rgba(15, 23, 42, 0.06)'
                              : 'rgba(255, 255, 255, 0.07)',
                        }}
                      >
                        <ZText
                          weight={isPayer ? 'bold' : 'semibold'}
                          style={{
                            fontSize: 11,
                            color: isPayer ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                          }}
                        >
                          {m.userId === currentUserId ? `${m.firstName} (Sen)` : m.firstName}
                        </ZText>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
            <Separator className="mx-3.5" />
          </>
        ) : null}

        {/* Row 3: Compact Date Selector */}
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setDateIdx((i) => (i + 1) % QUICK_DATES.length);
          }}
          className="px-3.5 py-2.5 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2">
            <Calendar size={14} color="#10B981" />
            <ZText weight="semibold" className="text-xs text-muted">
              Tarih
            </ZText>
          </View>
          <View className="flex-row items-center gap-1">
            <ZText weight="bold" className="text-xs text-foreground">
              {QUICK_DATES[dateIdx]}
            </ZText>
            <ChevronRight size={14} color="#64748B" />
          </View>
        </Pressable>
      </ListGroup>

      {/* Primary Action */}
      <Button
        variant="primary"
        size="md"
        isDisabled={amountMinor <= 0}
        onPress={handleSubmit}
      >
        <Button.Label>Harcamayı Kaydet</Button.Label>
      </Button>
    </AnimatedSheet>
  );
}
