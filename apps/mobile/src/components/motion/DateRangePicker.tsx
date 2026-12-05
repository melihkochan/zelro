import { Button, Chip, Surface } from 'heroui-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic } from '@/lib/haptics';

export interface DateRange {
  from: string;
  to?: string;
}

export interface DateRangePreset {
  label: string;
  value: DateRange;
}

const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const WEEKDAYS_TR = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_TR[m - 1]?.slice(0, 3) ?? m}`;
}

export function buildDefaultPresets(): DateRangePreset[] {
  const today = new Date();
  const addDays = (delta: number) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + delta);
    return formatIsoDate(dt);
  };
  const monthStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
  return [
    { label: 'Son 7 Gün', value: { from: addDays(-6), to: addDays(0) } },
    { label: 'Bu Ay', value: { from: monthStart, to: addDays(0) } },
    { label: 'Son 30 Gün', value: { from: addDays(-29), to: addDays(0) } },
    { label: 'Bu Hafta Sonu', value: { from: addDays(2), to: addDays(4) } },
  ];
}

interface DateRangePickerCalendarProps {
  mode?: 'range' | 'single';
  value: DateRange | null;
  onValueChange: (range: DateRange | null) => void;
  presets?: DateRangePreset[];
  onDone?: () => void;
}

export function DateRangePickerCalendar({
  mode = 'range',
  value,
  onValueChange,
  presets = buildDefaultPresets(),
  onDone,
}: DateRangePickerCalendarProps) {
  const initialRefDate = useMemo(() => {
    if (value?.from) {
      const [y, m] = value.from.split('-').map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [value?.from]);

  const [cursorYear, setCursorYear] = useState(initialRefDate.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(initialRefDate.getMonth());

  const daysGrid = useMemo(() => {
    const firstDayOfMonth = new Date(cursorYear, cursorMonth, 1);
    const totalDays = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    // Monday=0 .. Sunday=6
    const offset = (firstDayOfMonth.getDay() + 6) % 7;
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < offset; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const stepMonth = (delta: -1 | 1) => {
    triggerLightHaptic();
    const dt = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(dt.getFullYear());
    setCursorMonth(dt.getMonth());
  };

  const handleDayPress = (iso: string) => {
    triggerLightHaptic();
    if (mode === 'single') {
      onValueChange({ from: iso, to: iso });
      onDone?.();
      return;
    }

    if (!value || (value.from && value.to)) {
      onValueChange({ from: iso });
      return;
    }

    if (iso < value.from) {
      onValueChange({ from: iso, to: value.from });
    } else {
      onValueChange({ from: value.from, to: iso });
    }
  };

  return (
    <View className="gap-3">
      {/* Month Switcher */}
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => stepMonth(-1)}
          accessibilityLabel="Önceki Ay"
          className="h-8 w-8 rounded-full bg-surface-secondary border border-border items-center justify-center"
        >
          <ChevronLeft size={15} color="#CBD5E1" />
        </Pressable>

        <ZText weight="extrabold" className="text-sm text-foreground">
          {MONTHS_TR[cursorMonth]} {cursorYear}
        </ZText>

        <Pressable
          onPress={() => stepMonth(1)}
          accessibilityLabel="Sonraki Ay"
          className="h-8 w-8 rounded-full bg-surface-secondary border border-border items-center justify-center"
        >
          <ChevronRight size={15} color="#CBD5E1" />
        </Pressable>
      </View>

      {/* Weekday Header */}
      <View className="flex-row">
        {WEEKDAYS_TR.map((wd) => (
          <View key={wd} style={{ width: '14.285%', alignItems: 'center' }}>
            <ZText weight="bold" className="text-[10px] text-muted">
              {wd}
            </ZText>
          </View>
        ))}
      </View>

      {/* 7-Column Calendar Grid */}
      <View className="flex-row flex-wrap">
        {daysGrid.map((cell, idx) => {
          if (!cell.iso || !cell.day) {
            return <View key={`empty-${idx}`} style={{ width: '14.285%', height: 34 }} />;
          }
          const isStart = value?.from === cell.iso;
          const isEnd = value?.to === cell.iso;
          const inRange =
            Boolean(value?.from && value?.to) &&
            cell.iso >= value!.from &&
            cell.iso <= value!.to!;
          const selected = isStart || isEnd;

          return (
            <Pressable
              key={cell.iso}
              onPress={() => handleDayPress(cell.iso!)}
              style={{
                width: '14.285%',
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: selected ? 999 : inRange ? 8 : 0,
                backgroundColor: selected
                  ? '#10B981'
                  : inRange
                    ? 'rgba(16, 185, 129, 0.16)'
                    : 'transparent',
              }}
            >
              <ZText
                weight={selected ? 'extrabold' : 'semibold'}
                tabular
                style={{
                  fontSize: 12,
                  color: selected ? '#03150E' : inRange ? '#6EE7B7' : '#E2E8F0',
                }}
              >
                {cell.day}
              </ZText>
            </Pressable>
          );
        })}
      </View>

      {/* Quick Presets */}
      {presets.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-1.5">
            {presets.map((preset) => (
              <Pressable
                key={preset.label}
                onPress={() => {
                  triggerLightHaptic();
                  onValueChange(preset.value);
                  onDone?.();
                }}
                className="rounded-full bg-surface-secondary border border-border px-3 py-1.5"
              >
                <ZText weight="bold" className="text-[11px] text-foreground">
                  {preset.label}
                </ZText>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : null}

      {/* Footer Summary + Clear */}
      <View className="flex-row items-center justify-between pt-2 border-t border-border">
        <ZText weight="semibold" className="text-xs text-muted">
          {value?.from
            ? value.to && value.to !== value.from
              ? `${formatShortDateLabel(value.from)} – ${formatShortDateLabel(value.to)}`
              : formatShortDateLabel(value.from)
            : 'Tarih seçilmedi'}
        </ZText>

        <View className="flex-row items-center gap-1.5">
          {value ? (
            <Button
              variant="ghost"
              size="sm"
              onPress={() => onValueChange(null)}
            >
              <Button.Label>Temizle</Button.Label>
            </Button>
          ) : null}
          {onDone ? (
            <Button variant="primary" size="sm" onPress={onDone}>
              <Button.Label>Tamam</Button.Label>
            </Button>
          ) : null}
        </View>
      </View>
    </View>
  );
}

interface DateRangePickerDropdownProps {
  value: DateRange | null;
  onValueChange: (range: DateRange | null) => void;
  mode?: 'range' | 'single';
  placeholder?: string;
  presets?: DateRangePreset[];
}

/**
 * Compact pill trigger opening DateRangePicker inside an animated overlay (beUI DateRangePickerDropdown).
 */
export function DateRangePickerDropdown({
  value,
  onValueChange,
  mode = 'range',
  placeholder = 'Tarih Aralığı Seç',
  presets,
}: DateRangePickerDropdownProps) {
  const [open, setOpen] = useState(false);

  const label = value?.from
    ? value.to && value.to !== value.from
      ? `${formatShortDateLabel(value.from)} – ${formatShortDateLabel(value.to)}`
      : formatShortDateLabel(value.from)
    : placeholder;

  return (
    <>
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          setOpen(true);
        }}
        className="flex-row items-center gap-2 rounded-full bg-surface-secondary border border-border px-3 py-1.5"
      >
        <Calendar size={13} color="#10B981" />
        <ZText weight="bold" className="text-[11px] text-foreground">
          {label}
        </ZText>
        <Chip variant="soft" color="accent" size="sm">
          <Chip.Label>Takvim</Chip.Label>
        </Chip>
      </Pressable>

      {open ? (
        <Modal
          visible={open}
          transparent
          animationType="none"
          onRequestClose={() => setOpen(false)}
        >
          <Animated.View
            entering={FadeIn.duration(160)}
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 4, 8, 0.78)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 16,
            }}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <Animated.View
              entering={SlideInDown.springify().damping(22).stiffness(235)}
              style={{ width: '100%', maxWidth: 390 }}
            >
              <Surface
                variant="default"
                className="rounded-3xl bg-surface border border-border-strong p-4 gap-3"
              >
                <View className="flex-row items-center justify-between">
                  <ZText weight="extrabold" className="text-sm text-foreground">
                    Tarih Seçimi
                  </ZText>
                  <Pressable
                    onPress={() => setOpen(false)}
                    className="h-7 w-7 rounded-full bg-surface-secondary items-center justify-center"
                  >
                    <X size={14} color="#94A3B8" />
                  </Pressable>
                </View>

                <DateRangePickerCalendar
                  mode={mode}
                  value={value}
                  onValueChange={onValueChange}
                  presets={presets}
                  onDone={() => setOpen(false)}
                />
              </Surface>
            </Animated.View>
          </Animated.View>
        </Modal>
      ) : null}
    </>
  );
}
