import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic } from '@/lib/haptics';

export interface UnderlineTabItem<TKey extends string> {
  key: TKey;
  label: string;
}

interface UnderlineTabsProps<TKey extends string> {
  items: ReadonlyArray<UnderlineTabItem<TKey>>;
  value: TKey;
  onChange: (next: TKey) => void;
}

export function UnderlineTabs<TKey extends string>({
  items,
  value,
  onChange,
}: UnderlineTabsProps<TKey>) {
  const [width, setWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.key === value),
  );

  const tabWidth = width > 0 ? width / items.length : 0;
  const indicatorW = tabWidth > 16 ? tabWidth - 16 : tabWidth;
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (tabWidth > 0) {
      translateX.value = withSpring(activeIdx * tabWidth + 8, {
        damping: 20,
        stiffness: 260,
        mass: 0.75,
      });
    }
  }, [activeIdx, tabWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    width: indicatorW,
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="relative flex-row border-b border-border"
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              if (item.key !== value) {
                triggerLightHaptic();
                onChange(item.key);
              }
            }}
            className="flex-1 items-center py-3"
          >
            <ZText
              weight={active ? 'bold' : 'semibold'}
              numberOfLines={1}
              style={{ fontSize: items.length >= 5 ? 11.5 : 13 }}
              className={active ? 'text-foreground' : 'text-muted'}
            >
              {item.label}
            </ZText>
          </Pressable>
        );
      })}

      {tabWidth > 0 ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: 0,
              height: 2.5,
              borderRadius: 999,
              backgroundColor: '#10B981',
            },
            indicatorStyle,
          ]}
        />
      ) : null}
    </View>
  );
}
