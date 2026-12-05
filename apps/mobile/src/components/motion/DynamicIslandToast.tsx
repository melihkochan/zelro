import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';

export function DynamicIslandToast() {
  const { toast, clearToast } = useDemoWorkspaceStore();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clearToast, 2800);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const isWarning = toast.tone === 'warning';
  const isInfo = toast.tone === 'info';

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(18).stiffness(280)}
      exiting={FadeOutUp.duration(180)}
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 48,
        left: 16,
        right: 16,
        zIndex: 950,
        elevation: 40,
        alignItems: 'center',
      }}
    >
      <View
        className="flex-row items-center gap-2.5 rounded-full bg-[#0D1017] px-4 py-2.5 shadow-xl max-w-[390px]"
        style={{ borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.18)' }}
      >
        <View
          className={`h-6 w-6 rounded-full items-center justify-center ${
            isWarning
              ? 'bg-warning/20'
              : isInfo
                ? 'bg-sky-500/20'
                : 'bg-primary/20'
          }`}
        >
          {isWarning ? (
            <AlertTriangle size={13} color="#F59E0B" />
          ) : isInfo ? (
            <Sparkles size={13} color="#38BDF8" />
          ) : (
            <CheckCircle2 size={13} color="#10B981" />
          )}
        </View>
        <Text className="text-xs font-semibold text-white shrink" numberOfLines={1}>
          {toast.title}
        </Text>
      </View>
    </Animated.View>
  );
}
