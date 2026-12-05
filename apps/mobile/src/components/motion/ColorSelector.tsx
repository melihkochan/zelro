import { LinearGradient } from 'expo-linear-gradient';
import { Button, InputGroup, Surface } from 'heroui-native';
import { Check, Palette } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  type GestureResponderEvent,
  Platform,
  Pressable,
  View,
} from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import {
  clamp01,
  type HsvColor,
  hexToHsv,
  hsvToHex,
  hsvToRgb,
  normalizeHex,
} from '@/components/motion/color-math';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

export { hexToHsv, hsvToHex, hsvToRgb, normalizeHex, type HsvColor };

export const ZELRO_COLOR_SWATCHES = [
  { id: 'emerald', label: 'Zümrüt', value: '#10B981' },
  { id: 'sky', label: 'Gökyüzü', value: '#38BDF8' },
  { id: 'violet', label: 'Mor', value: '#A855F7' },
  { id: 'rose', label: 'Mercan', value: '#FB7185' },
  { id: 'amber', label: 'Kehribar', value: '#F59E0B' },
  { id: 'cyan', label: 'Turkuaz', value: '#06B6D4' },
  { id: 'indigo', label: 'İndigo', value: '#6366F1' },
  { id: 'pink', label: 'Pembe', value: '#EC4899' },
] as const;

interface ColorSelectorProps {
  value: string;
  onValueChange: (hex: string) => void;
  label?: string;
}

/**
 * Animated swatch row with ring selection indicator (beUI Animated Color Selector).
 */
export function ColorSelector({
  value,
  onValueChange,
  label = 'Renk Seç',
}: ColorSelectorProps) {
  return (
    <View className="gap-2">
      {label ? (
        <ZText weight="semibold" className="text-[11px] text-muted uppercase">
          {label}
        </ZText>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2.5">
        {ZELRO_COLOR_SWATCHES.map((swatch) => {
          const selected = swatch.value.toLowerCase() === value.toLowerCase();
          return (
            <Pressable
              key={swatch.id}
              onPress={() => {
                triggerLightHaptic();
                onValueChange(swatch.value);
              }}
              accessibilityLabel={`${swatch.label} rengi`}
              accessibilityState={{ selected }}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                padding: 3,
                borderWidth: 2,
                borderColor: selected ? swatch.value : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: swatch.value,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {selected ? <Check size={12} color="#03150E" strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

interface ColorPickerProps {
  value: string;
  onValueChange: (hex: string) => void;
  onValueCommit?: (hex: string) => void;
  label?: string;
}

function getRelativePoint(
  e: GestureResponderEvent,
  ref: React.RefObject<React.ComponentRef<typeof View> | null>,
  fallbackSize: { width: number; height: number },
): { xRatio: number; yRatio: number } {
  const ne = e.nativeEvent as unknown as {
    locationX?: number;
    locationY?: number;
    pageX?: number;
    pageY?: number;
    clientX?: number;
    clientY?: number;
  };

  if (Platform.OS === 'web' && ref.current) {
    const domNode = ref.current as unknown as {
      getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
    };
    const rect = domNode.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
      const clientX =
        typeof ne.clientX === 'number'
          ? ne.clientX
          : typeof ne.pageX === 'number'
            ? ne.pageX - (typeof window !== 'undefined' ? window.scrollX : 0)
            : rect.left + (ne.locationX ?? 0);
      const clientY =
        typeof ne.clientY === 'number'
          ? ne.clientY
          : typeof ne.pageY === 'number'
            ? ne.pageY - (typeof window !== 'undefined' ? window.scrollY : 0)
            : rect.top + (ne.locationY ?? 0);
      return {
        xRatio: clamp01((clientX - rect.left) / rect.width),
        yRatio: clamp01((clientY - rect.top) / rect.height),
      };
    }
  }

  const w = Math.max(1, fallbackSize.width);
  const h = Math.max(1, fallbackSize.height);
  return {
    xRatio: clamp01((ne.locationX ?? 0) / w),
    yRatio: clamp01((ne.locationY ?? 0) / h),
  };
}

/**
 * Interactive 2D Saturation/Brightness Canvas + Rainbow Hue Slider + Swatches + Hex Input (beUI Color Picker).
 */
export function ColorPicker({
  value,
  onValueChange,
  onValueCommit,
  label = 'Grup Tema Rengi',
}: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(() => normalizeHex(value));
  const [areaSize, setAreaSize] = useState({ width: 280, height: 156 });
  const [hueWidth, setHueWidth] = useState(280);

  const areaRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const hueRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const hsvRef = useRef<HsvColor>(hsv);
  hsvRef.current = hsv;

  useEffect(() => {
    const incoming = normalizeHex(value);
    setHexDraft(incoming);
    const currentDerived = hsvToHex(hsvRef.current.h, hsvRef.current.s, hsvRef.current.v);
    if (incoming !== currentDerived) {
      const parsed = hexToHsv(incoming);
      hsvRef.current = parsed;
      setHsv(parsed);
    }
  }, [value]);

  const activeHex = useMemo(
    () => hsvToHex(hsv.h, hsv.s, hsv.v),
    [hsv.h, hsv.s, hsv.v],
  );
  const pureHueHex = useMemo(() => hsvToHex(hsv.h, 1, 1), [hsv.h]);
  const rgb = useMemo(() => hsvToRgb(hsv.h, hsv.s, hsv.v), [hsv.h, hsv.s, hsv.v]);

  const updateFromHsv = (next: HsvColor, commit = false) => {
    hsvRef.current = next;
    setHsv(next);
    const nextHex = hsvToHex(next.h, next.s, next.v);
    setHexDraft(nextHex);
    onValueChange(nextHex);
    if (commit) {
      triggerSuccessHaptic();
      onValueCommit?.(nextHex);
    }
  };

  const handleAreaPoint = (e: GestureResponderEvent, commit = false) => {
    const { xRatio, yRatio } = getRelativePoint(e, areaRef, areaSize);
    updateFromHsv(
      {
        h: hsvRef.current.h,
        s: xRatio,
        v: 1 - yRatio,
      },
      commit,
    );
  };

  const handleHuePoint = (e: GestureResponderEvent, commit = false) => {
    const { xRatio } = getRelativePoint(e, hueRef, { width: hueWidth, height: 28 });
    updateFromHsv(
      {
        h: Math.min(359.5, xRatio * 360),
        s: hsvRef.current.s,
        v: hsvRef.current.v,
      },
      commit,
    );
  };

  const applyHex = () => {
    const clean = hexDraft.trim();
    const prefixed = clean.startsWith('#') ? clean : `#${clean}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(prefixed)) {
      const upper = prefixed.toUpperCase();
      const parsed = hexToHsv(upper);
      hsvRef.current = parsed;
      setHsv(parsed);
      setHexDraft(upper);
      triggerSuccessHaptic();
      onValueChange(upper);
      onValueCommit?.(upper);
    }
  };

  const thumbLeft = Math.max(0, Math.min(areaSize.width, hsv.s * areaSize.width)) - 11;
  const thumbTop = Math.max(0, Math.min(areaSize.height, (1 - hsv.v) * areaSize.height)) - 11;
  const hueThumbLeft =
    Math.max(0, Math.min(hueWidth, (hsv.h / 360) * hueWidth)) - 11;

  return (
    <Animated.View
      layout={LinearTransition.springify().damping(20).stiffness(220)}
      className="gap-3"
    >
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          setOpen((o) => !o);
        }}
        className="flex-row items-center justify-between rounded-2xl bg-surface-secondary border border-border px-3.5 py-2.5"
      >
        <View className="flex-row items-center gap-2.5">
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 8,
              backgroundColor: activeHex,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.25)',
            }}
          />
          <View>
            <ZText weight="bold" className="text-xs text-foreground">
              {label}
            </ZText>
            <ZText weight="medium" tabular className="text-[10px] text-muted">
              {activeHex} · Değiştirmek için dokun
            </ZText>
          </View>
        </View>
        <Palette size={16} color={activeHex} />
      </Pressable>

      {open ? (
        <Surface variant="secondary" className="rounded-2xl border border-border p-3.5 gap-3.5">
          {/* Interactive 2D Saturation / Brightness Canvas */}
          <View
            ref={areaRef}
            accessible
            accessibilityLabel="Renk alanı seçici"
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && height > 0) {
                setAreaSize({ width, height });
              }
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => handleAreaPoint(e, false)}
            onResponderMove={(e) => handleAreaPoint(e, false)}
            onResponderRelease={(e) => handleAreaPoint(e, true)}
            style={{
              height: 156,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: pureHueHex,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.14)',
              position: 'relative',
            }}
          >
            {/* White -> Transparent horizontal saturation gradient */}
            <LinearGradient
              colors={['#FFFFFF', 'rgba(255,255,255,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
              }}
            />
            {/* Transparent -> Black vertical brightness gradient */}
            <LinearGradient
              colors={['rgba(0,0,0,0)', '#000000']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
              }}
            />

            {/* Live Selection Thumb */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: thumbLeft,
                top: thumbTop,
                width: 22,
                height: 22,
                borderRadius: 999,
                borderWidth: 2.5,
                borderColor: '#FFFFFF',
                backgroundColor: activeHex,
                shadowColor: '#000000',
                shadowOpacity: 0.45,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            />
          </View>

          {/* Interactive Rainbow Hue Slider */}
          <View
            ref={hueRef}
            accessible
            accessibilityLabel="Renk tonu kaydırıcı"
            onLayout={(e) => {
              const { width } = e.nativeEvent.layout;
              if (width > 0) setHueWidth(width);
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => handleHuePoint(e, false)}
            onResponderMove={(e) => handleHuePoint(e, false)}
            onResponderRelease={(e) => handleHuePoint(e, true)}
            style={{
              height: 28,
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <View
              pointerEvents="none"
              style={{
                height: 14,
                borderRadius: 999,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.16)',
              }}
            >
              <LinearGradient
                colors={[
                  '#FF0000',
                  '#FFFF00',
                  '#00FF00',
                  '#00FFFF',
                  '#0000FF',
                  '#FF00FF',
                  '#FF0000',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ flex: 1 }}
              />
            </View>

            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: hueThumbLeft,
                top: 3,
                width: 22,
                height: 22,
                borderRadius: 999,
                borderWidth: 2.5,
                borderColor: '#FFFFFF',
                backgroundColor: pureHueHex,
                shadowColor: '#000000',
                shadowOpacity: 0.45,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            />
          </View>

          {/* Live HEX + RGB Readout */}
          <View className="flex-row items-center justify-between rounded-xl bg-surface border border-border px-3 py-2">
            <View className="flex-row items-center gap-2">
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 6,
                  backgroundColor: activeHex,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              />
              <ZText weight="bold" tabular className="text-xs text-foreground">
                {activeHex}
              </ZText>
            </View>
            <ZText weight="medium" tabular className="text-[11px] text-muted">
              RGB({rgb.r}, {rgb.g}, {rgb.b})
            </ZText>
          </View>

          <ColorSelector
            value={activeHex}
            onValueChange={(hex) => {
              const parsed = hexToHsv(hex);
              updateFromHsv(parsed, true);
            }}
            label="Hızlı Palet"
          />

          <View className="flex-row items-center gap-2">
            <View className="flex-1">
              <InputGroup>
                <InputGroup.Prefix isDecorative>
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(hexDraft)
                        ? hexDraft
                        : activeHex,
                    }}
                  />
                </InputGroup.Prefix>
                <InputGroup.Input
                  value={hexDraft}
                  onChangeText={setHexDraft}
                  placeholder="#10B981"
                  autoCapitalize="characters"
                  maxLength={7}
                />
              </InputGroup>
            </View>
            <Button variant="secondary" size="sm" onPress={applyHex}>
              <Button.Label>Uygula</Button.Label>
            </Button>
          </View>
        </Surface>
      ) : null}
    </Animated.View>
  );
}
