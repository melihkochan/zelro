import React from 'react';
import { ScrollView, View } from 'react-native';
import { SpringPressable } from '@/components/motion/SpringPressable';
import { ZText } from '@/components/ui/ZText';

export interface CountFilterItem<TKey extends string> {
  key: TKey;
  label: string;
  count: number;
}

interface CountFilterPillsProps<TKey extends string> {
  items: ReadonlyArray<CountFilterItem<TKey>>;
  value: TKey;
  onChange: (next: TKey) => void;
}

export function CountFilterPills<TKey extends string>({
  items,
  value,
  onChange,
}: CountFilterPillsProps<TKey>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-4 px-4"
    >
      <View className="flex-row items-center gap-2 pr-6">
        {items.map((item) => {
          const active = item.key === value;
          return (
            <SpringPressable
              key={item.key}
              scaleTo={0.95}
              onPress={() => onChange(item.key)}
              className={`h-9 flex-row items-center gap-1.5 rounded-full px-3.5 border ${
                active
                  ? 'bg-accent border-accent'
                  : 'bg-surface-secondary border-border'
              }`}
            >
              <ZText
                weight={active ? 'bold' : 'semibold'}
                style={active ? { color: '#03150E' } : undefined}
                className={`text-xs ${active ? '' : 'text-foreground'}`}
              >
                {item.label}
              </ZText>
              <View
                className="rounded-full px-1.5 py-0.5 min-w-[20px] items-center justify-center"
                style={{
                  backgroundColor: active
                    ? 'rgba(3, 21, 14, 0.16)'
                    : 'rgba(148, 163, 184, 0.14)',
                }}
              >
                <ZText
                  weight="extrabold"
                  tabular
                  style={
                    active
                      ? { color: '#03150E', fontSize: 10 }
                      : { fontSize: 10 }
                  }
                  className={active ? '' : 'text-muted'}
                >
                  {item.count}
                </ZText>
              </View>
            </SpringPressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
