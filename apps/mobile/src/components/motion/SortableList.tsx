import { Button } from 'heroui-native';
import { ArrowDown, ArrowUp, GripVertical, RotateCcw } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic } from '@/lib/haptics';

export interface SortableItemBase {
  id: string;
}

interface SortableListProps<T extends SortableItemBase> {
  items: T[];
  getItemLabel: (item: T) => string;
  onItemsChange: (nextItems: T[]) => void;
  renderItemContent: (item: T, index: number) => React.ReactNode;
  showUndo?: boolean;
  disabled?: boolean;
}

/**
 * Spring-animated sortable list with grip handles, Up/Down keyboard/touch controls, and Undo (beUI SortableList).
 */
export function SortableList<T extends SortableItemBase>({
  items,
  getItemLabel,
  onItemsChange,
  renderItemContent,
  showUndo = true,
  disabled = false,
}: SortableListProps<T>) {
  const [previousOrder, setPreviousOrder] = useState<T[] | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const moveItem = (index: number, delta: -1 | 1) => {
    if (disabled) return;
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    setPreviousOrder(items);
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);

    triggerLightHaptic();
    setAnnouncement(`${getItemLabel(moved)} (${targetIndex + 1}/${next.length})`);
    onItemsChange(next);
  };

  const handleUndo = () => {
    if (!previousOrder || disabled) return;
    triggerLightHaptic();
    onItemsChange(previousOrder);
    setPreviousOrder(null);
    setAnnouncement('Sıralama geri alındı');
  };

  return (
    <View className="gap-2.5">
      <View className="gap-2">
        {items.map((item, idx) => (
          <Animated.View
            key={item.id}
            layout={LinearTransition.springify().damping(20).stiffness(230)}
            className="rounded-2xl bg-surface-secondary border border-border p-3 flex-row items-center gap-2.5"
          >
            <View
              accessibilityLabel={`Sırala: ${getItemLabel(item)}`}
              className="h-8 w-6 items-center justify-center opacity-70"
            >
              <GripVertical size={15} color="#94A3B8" />
            </View>

            <View className="flex-1">{renderItemContent(item, idx)}</View>

            <View className="flex-row items-center gap-1">
              <Pressable
                disabled={disabled || idx === 0}
                onPress={() => moveItem(idx, -1)}
                accessibilityLabel={`${getItemLabel(item)} yukarı taşı`}
                className="h-7 w-7 rounded-lg bg-surface border border-border items-center justify-center"
                style={{ opacity: idx === 0 || disabled ? 0.35 : 1 }}
              >
                <ArrowUp size={13} color="#CBD5E1" />
              </Pressable>
              <Pressable
                disabled={disabled || idx === items.length - 1}
                onPress={() => moveItem(idx, 1)}
                accessibilityLabel={`${getItemLabel(item)} aşağı taşı`}
                className="h-7 w-7 rounded-lg bg-surface border border-border items-center justify-center"
                style={{ opacity: idx === items.length - 1 || disabled ? 0.35 : 1 }}
              >
                <ArrowDown size={13} color="#CBD5E1" />
              </Pressable>
            </View>
          </Animated.View>
        ))}
      </View>

      {showUndo && previousOrder ? (
        <View className="flex-row items-center justify-between px-1">
          <ZText weight="medium" className="text-[11px] text-muted" numberOfLines={1}>
            {announcement ?? 'Sıralama güncellendi'}
          </ZText>
          <Button variant="secondary" size="sm" onPress={handleUndo}>
            <RotateCcw size={13} color="#10B981" />
            <Button.Label>Geri Al</Button.Label>
          </Button>
        </View>
      ) : null}
    </View>
  );
}
