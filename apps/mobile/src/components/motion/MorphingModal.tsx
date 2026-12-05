import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

export interface MorphingModalProps {
  viewId: string | null;
  onClose: () => void;
  placement?: 'bottom' | 'center';
  children: React.ReactNode;
}

/**
 * Single modal surface that smoothly morphs its height as you switch inner views (beUI MorphingModal).
 */
export function MorphingModal({
  viewId,
  onClose,
  placement = 'center',
  children,
}: MorphingModalProps) {
  const visible = viewId !== null;
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(140)}
        style={{
          flex: 1,
          backgroundColor: 'rgba(2, 4, 8, 0.80)',
          justifyContent: placement === 'bottom' ? 'flex-end' : 'center',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingBottom: placement === 'bottom' ? 24 : 16,
          paddingTop: 24,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <Animated.View
          entering={SlideInDown.springify().damping(22).stiffness(235).mass(0.85)}
          exiting={SlideOutDown.duration(180)}
          layout={LinearTransition.springify().damping(22).stiffness(240)}
          style={{ width: '100%', maxWidth: 406 }}
        >
          <View className="rounded-4xl bg-surface border border-border-strong p-5 overflow-hidden">
            <Animated.View
              key={viewId}
              entering={FadeIn.duration(200)}
              exiting={FadeOut.duration(120)}
            >
              {children}
            </Animated.View>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
