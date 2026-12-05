import { ChevronRight } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useUniwind } from 'uniwind';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic } from '@/lib/haptics';

export interface ExpandableActionBarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
  onClick?: () => void;
  disabled?: boolean;
}

interface ExpandableActionBarProps {
  items: ExpandableActionBarItem[];
  activeId?: string;
  defaultExpanded?: boolean;
  onAction?: (item: ExpandableActionBarItem) => void;
}

/**
 * Compact glass pill action bar that smoothly expands icon controls into labeled pills (beUI ExpandableActionBar).
 */
export function ExpandableActionBar({
  items,
  activeId,
  defaultExpanded = false,
  onAction,
}: ExpandableActionBarProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Animated.View
        layout={LinearTransition.springify().damping(20).stiffness(230)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          padding: 5,
          borderRadius: 999,
          backgroundColor: isLight
            ? 'rgba(255, 255, 255, 0.94)'
            : 'rgba(15, 20, 30, 0.72)',
          borderWidth: 1,
          borderColor: isLight
            ? 'rgba(15, 23, 42, 0.10)'
            : 'rgba(148, 163, 184, 0.22)',
        }}
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <Pressable
              key={item.id}
              disabled={item.disabled}
              accessibilityLabel={item.label}
              onPress={() => {
                triggerLightHaptic();
                item.onClick?.();
                onAction?.(item);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: expanded ? 6 : 0,
                paddingHorizontal: expanded ? 12 : 10,
                paddingVertical: 8,
                borderRadius: 999,
                opacity: item.disabled ? 0.45 : 1,
                backgroundColor: isActive
                  ? isLight
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(16, 185, 129, 0.22)'
                  : isLight
                    ? 'rgba(15, 23, 42, 0.05)'
                    : 'rgba(255, 255, 255, 0.05)',
                borderWidth: 1,
                borderColor: isActive
                  ? 'rgba(52, 211, 153, 0.45)'
                  : 'transparent',
              }}
            >
              <View style={{ position: 'relative' }}>
                {item.icon}
                {!expanded && item.badge ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -5,
                      right: -6,
                      minWidth: 14,
                      height: 14,
                      borderRadius: 999,
                      backgroundColor: '#10B981',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 3,
                    }}
                  >
                    <ZText weight="extrabold" style={{ fontSize: 8, color: '#03150E' }}>
                      {item.badge}
                    </ZText>
                  </View>
                ) : null}
              </View>

              {expanded ? (
                <ZText
                  weight="bold"
                  style={{
                    fontSize: 11,
                    color: isActive
                      ? isLight
                        ? '#047857'
                        : '#6EE7B7'
                      : isLight
                        ? '#0F172A'
                        : '#F1F5F9',
                  }}
                >
                  {item.label}
                </ZText>
              ) : null}

              {expanded && item.badge ? (
                <View
                  style={{
                    paddingHorizontal: 5,
                    paddingVertical: 1,
                    borderRadius: 999,
                    backgroundColor: '#10B981',
                  }}
                >
                  <ZText weight="extrabold" style={{ fontSize: 9, color: '#03150E' }}>
                    {item.badge}
                  </ZText>
                </View>
              ) : null}
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setExpanded((e) => !e);
          }}
          accessibilityLabel={expanded ? 'Daralt' : 'Etiketleri Göster'}
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            backgroundColor: isLight
              ? 'rgba(15, 23, 42, 0.06)'
              : 'rgba(255, 255, 255, 0.08)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              transform: [{ rotate: expanded ? '180deg' : '0deg' }],
            }}
          >
            <ChevronRight size={14} color="#94A3B8" />
          </View>
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
}
