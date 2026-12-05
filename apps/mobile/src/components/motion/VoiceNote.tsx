import { Check, Mic, Send, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { LivePulseDot } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';

interface VoiceNoteProps {
  onSend: (durationMs: number) => void;
  onDiscard?: () => void;
  maxDurationSeconds?: number;
  disabled?: boolean;
}

const WAVE_PATTERN = [0.35, 0.72, 0.96, 0.54, 0.85, 0.42, 0.9, 0.62, 0.48, 0.78];

/**
 * Interactive Voice Note recorder bar: mic opens into live waveform + timer, discard or send (beUI VoiceNote).
 */
export function VoiceNote({
  onSend,
  onDiscard,
  maxDurationSeconds = 60,
  disabled = false,
}: VoiceNoteProps) {
  const [recording, setRecording] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [tickFrame, setTickFrame] = useState(0);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const id = setInterval(() => {
      const next = Date.now() - started;
      setElapsedMs(next);
      setTickFrame((f) => f + 1);
      if (next >= maxDurationSeconds * 1000) {
        setRecording(false);
        setJustSent(true);
        onSend(next);
      }
    }, 120);
    return () => clearInterval(id);
  }, [recording, maxDurationSeconds, onSend]);

  useEffect(() => {
    if (!justSent) return;
    const t = setTimeout(() => setJustSent(false), 1100);
    return () => clearTimeout(t);
  }, [justSent]);

  const secs = Math.floor(elapsedMs / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(1, '0');
  const ss = String(secs % 60).padStart(2, '0');

  if (!recording) {
    return (
      <Pressable
        disabled={disabled}
        accessibilityLabel="Sesli Not Kaydet"
        onPress={() => {
          triggerLightHaptic();
          setElapsedMs(0);
          setRecording(true);
        }}
        className="h-11 w-11 rounded-2xl bg-surface-secondary border border-border items-center justify-center"
        style={{ opacity: disabled ? 0.5 : 1 }}
      >
        {justSent ? (
          <Check size={17} color="#10B981" />
        ) : (
          <Mic size={17} color="#38BDF8" />
        )}
      </Pressable>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      layout={LinearTransition.springify().damping(20).stiffness(230)}
      className="flex-row items-center gap-2 rounded-2xl bg-surface-secondary border border-primary/50 px-2.5 h-11 flex-1"
    >
      <Pressable
        accessibilityLabel="Kaydı İptal Et"
        onPress={() => {
          triggerLightHaptic();
          setRecording(false);
          setElapsedMs(0);
          onDiscard?.();
        }}
        className="h-8 w-8 rounded-xl bg-danger/15 items-center justify-center"
      >
        <Trash2 size={14} color="#FB7185" />
      </Pressable>

      <LivePulseDot size={6} color="#FB7185" />

      <ZText weight="bold" tabular className="text-xs text-foreground">
        {mm}:{ss}
      </ZText>

      {/* Live oscillating waveform */}
      <View className="flex-1 flex-row items-center justify-center gap-1">
        {WAVE_PATTERN.map((base, idx) => {
          const factor = WAVE_PATTERN[(idx + tickFrame) % WAVE_PATTERN.length] ?? base;
          return (
            <View
              key={idx}
              style={{
                width: 3,
                height: Math.max(5, Math.round(20 * factor)),
                borderRadius: 99,
                backgroundColor: '#38BDF8',
              }}
            />
          );
        })}
      </View>

      <Pressable
        accessibilityLabel="Sesli Notu Gönder"
        onPress={() => {
          const finalDuration = Math.max(1200, elapsedMs);
          setRecording(false);
          setElapsedMs(0);
          setJustSent(true);
          triggerSuccessHaptic();
          onSend(finalDuration);
        }}
        className="h-8 w-8 rounded-xl bg-accent items-center justify-center"
      >
        <Send size={14} color="#03150E" />
      </Pressable>
    </Animated.View>
  );
}
