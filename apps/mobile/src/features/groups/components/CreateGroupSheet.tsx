import { CURRENCY_METADATA, PLAN_LIMITS, type CurrencyCode, type GroupType } from '@zelro/shared';
import {
  Button,
  CloseButton,
  InputGroup,
  ListGroup,
  Separator,
  Switch,
} from 'heroui-native';
import { Lock, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { AnimatedSheet } from '@/components/motion/MotionPrimitives';
import { ColorSelector } from '@/components/motion/ColorSelector';
import { type DateRange, DateRangePickerDropdown } from '@/components/motion/DateRangePicker';
import { ZText } from '@/components/ui/ZText';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/lib/haptics';

const GROUP_TYPE_OPTIONS: Array<{ type: GroupType; label: string }> = [
  { type: 'home', label: 'Ev' },
  { type: 'trip', label: 'Tatil' },
  { type: 'couple', label: 'Çift' },
  { type: 'friends', label: 'Arkadaş' },
  { type: 'personal', label: 'Kişisel' },
];

const CURRENCY_OPTIONS: CurrencyCode[] = ['TRY', 'USD', 'EUR'];

export function CreateGroupSheet() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  const {
    activeSheet,
    closeSheet,
    currentUser,
    groups,
    tryCreateGroup,
    showToast,
  } = useDemoWorkspaceStore();

  const isOpen = activeSheet?.type === 'create-group';
  const defaultType =
    activeSheet?.type === 'create-group' ? activeSheet.defaultType : undefined;
  const [name, setName] = useState('');
  const [type, setType] = useState<GroupType>(defaultType ?? 'friends');

  useEffect(() => {
    if (isOpen) {
      setType(defaultType ?? 'friends');
    }
  }, [isOpen, defaultType]);
  const [currency, setCurrency] = useState<CurrencyCode>('TRY');
  const [accentColor, setAccentColor] = useState('#10B981');
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [approvalRequired, setApprovalRequired] = useState(true);

  if (!isOpen) return null;

  const maxFree = PLAN_LIMITS.free.maxActiveGroups ?? 5;
  const isFreeAtLimit = currentUser.planTier === 'free' && groups.length >= maxFree;

  const handleCreate = () => {
    const cleanName = name.trim() || `Yeni Grup #${groups.length + 1}`;
    const result = tryCreateGroup({
      name: cleanName,
      type,
      currency,
      approvalRequired,
      accentColor,
      dateRange: dateRange ?? undefined,
    });

    if (!result.created) {
      triggerWarningHaptic();
      showToast(`Ücretsiz planda ${maxFree} grup limitine ulaşıldı`, 'warning');
      return;
    }

    triggerSuccessHaptic();
    showToast(`${cleanName} izole alanı oluşturuldu`, 'success');
    setName('');
  };

  return (
    <AnimatedSheet visible={isOpen} onClose={closeSheet}>
      {/* Compact Minimalist Header */}
      <View className="flex-row items-center justify-between" style={{ minHeight: 36 }}>
        <View className="flex-row items-center gap-2">
          <ZText weight="extrabold" className="text-base text-foreground tracking-tight">
            Yeni Grup Alanı
          </ZText>
          <View
            className="rounded-full px-2 py-0.5"
            style={{
              backgroundColor: isLight
                ? 'rgba(16, 185, 129, 0.12)'
                : 'rgba(16, 185, 129, 0.15)',
            }}
          >
            <ZText
              weight="bold"
              tabular
              style={{ fontSize: 10, color: isLight ? '#047857' : '#34D399' }}
            >
              {currentUser.planTier === 'pro'
                ? 'Pro ∞'
                : `${groups.length}/${maxFree}`}
            </ZText>
          </View>
        </View>
        <CloseButton onPress={closeSheet} />
      </View>

      {/* Group Name HeroUI InputGroup */}
      <InputGroup>
        <InputGroup.Prefix isDecorative>
          <Users size={15} color="#10B981" />
        </InputGroup.Prefix>
        <InputGroup.Input
          value={name}
          onChangeText={setName}
          placeholder="Örn: Bodrum Tatili, Moda Ev..."
        />
      </InputGroup>

      {/* Compact Single-Row Group Type Pills */}
      <View className="gap-1.5">
        <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
          GRUP TÜRÜ
        </ZText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1">
          <View className="flex-row gap-1.5 px-1">
            {GROUP_TYPE_OPTIONS.map((item) => {
              const active = item.type === type;
              return (
                <Pressable
                  key={item.type}
                  onPress={() => {
                    triggerLightHaptic();
                    setType(item.type);
                  }}
                  className="rounded-full px-3 py-1.5"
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
                  <ZText
                    weight={active ? 'bold' : 'semibold'}
                    style={{
                      fontSize: 12,
                      color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                    }}
                  >
                    {item.label}
                  </ZText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Compact Single-Row Currency Pills */}
      <View className="flex-row items-center justify-between gap-2">
        <ZText weight="bold" className="text-[11px] uppercase tracking-wider text-muted">
          PARA BİRİMİ
        </ZText>
        <View className="flex-row gap-1.5">
          {CURRENCY_OPTIONS.map((code) => {
            const active = code === currency;
            const sym = CURRENCY_METADATA[code]?.symbol ?? code;
            return (
              <Pressable
                key={code}
                onPress={() => {
                  triggerLightHaptic();
                  setCurrency(code);
                }}
                className="rounded-full px-3 py-1"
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
                <ZText
                  weight={active ? 'bold' : 'semibold'}
                  style={{
                    fontSize: 11,
                    color: active ? '#03150E' : isLight ? '#334155' : '#CBD5E1',
                  }}
                >
                  {sym} {code}
                </ZText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Unified Settings Card (HeroUI ListGroup) */}
      <ListGroup
        variant="secondary"
        className="rounded-2xl bg-surface-secondary border border-border overflow-hidden"
      >
        <View className="p-3">
          <ColorSelector
            value={accentColor}
            onValueChange={setAccentColor}
            label="Grup Tema Rengi"
          />
        </View>

        {type === 'trip' ? (
          <>
            <Separator className="mx-3.5" />
            <View className="p-3 gap-1.5">
              <ZText weight="semibold" className="text-xs text-muted">
                GEZİ TARİH ARALIĞI
              </ZText>
              <DateRangePickerDropdown
                value={dateRange}
                onValueChange={setDateRange}
                placeholder="Başlangıç – Bitiş Seç"
              />
            </View>
          </>
        ) : null}

        <Separator className="mx-3.5" />

        <View className="flex-row items-center justify-between px-3.5 py-3 gap-3">
          <View className="flex-row items-center gap-2.5 flex-1">
            <Lock size={15} color="#10B981" />
            <View className="flex-1">
              <ZText weight="semibold" className="text-xs text-foreground">
                Onaylı Katılım
              </ZText>
              <ZText weight="medium" className="text-[11px] text-muted">
                Davet koduyla gelenler yönetici onayı bekler
              </ZText>
            </View>
          </View>
          <Switch
            isSelected={approvalRequired}
            onSelectedChange={(val) => {
              triggerLightHaptic();
              setApprovalRequired(val);
            }}
          />
        </View>
      </ListGroup>

      <Button
        variant={isFreeAtLimit ? 'secondary' : 'primary'}
        size="md"
        onPress={handleCreate}
      >
        <Button.Label>
          {isFreeAtLimit ? 'Limiti Aç (Zelro Pro)' : 'İzole Grubu Oluştur'}
        </Button.Label>
      </Button>
    </AnimatedSheet>
  );
}
