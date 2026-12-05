import { router } from 'expo-router';
import { Button, Card, Chip } from 'heroui-native';
import { Compass, Home } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SpecularHighlight } from '@/components/motion/MotionPrimitives';
import { ZText } from '@/components/ui/ZText';

interface NotFoundGlitchProps {
  code?: string;
  title?: string;
  description?: string;
  homeLabel?: string;
  browseLabel?: string;
  onHome?: () => void;
  onBrowse?: () => void;
}

const GLYPHS = '01479ZX#%@!?';

/**
 * Scramble-to-resolve 404 glitch display with chromatic split layers (beUI Glitch 404 Page).
 */
export function NotFoundGlitch({
  code = '404',
  title = 'Sayfa veya kayıt bulunamadı',
  description = 'Aradığın rota, mekan ya da izole grup bağlantısı taşınmış veya kaldırılmış olabilir.',
  homeLabel = 'Özete Dön',
  browseLabel = 'Keşfe Git',
  onHome,
  onBrowse,
}: NotFoundGlitchProps) {
  const [displayCode, setDisplayCode] = useState(code);

  useEffect(() => {
    let step = 0;
    const total = 14;
    const id = setInterval(() => {
      step += 1;
      if (step >= total) {
        setDisplayCode(code);
        clearInterval(id);
        return;
      }
      const next = Array.from(code)
        .map((ch, idx) =>
          step / total > (idx + 0.5) / code.length
            ? ch
            : GLYPHS[(step * 7 + idx * 3) % GLYPHS.length],
        )
        .join('');
      setDisplayCode(next);
    }, 45);
    return () => clearInterval(id);
  }, [code]);

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(18).stiffness(190)}
      className="w-full"
    >
      <Card className="bg-surface border border-border rounded-4xl overflow-hidden relative">
        <SpecularHighlight tintColor="rgba(251, 113, 133, 0.42)" />
        <Card.Body className="p-6 items-center gap-4">
          <Chip variant="soft" color="danger" size="sm">
            <Chip.Label>HATA · {code}</Chip.Label>
          </Chip>

          {/* Chromatic Split 404 Glitch Stage */}
          <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
            <ZText
              weight="extrabold"
              tabular
              style={{
                position: 'absolute',
                fontSize: 64,
                letterSpacing: 6,
                color: 'rgba(56, 189, 248, 0.55)',
                transform: [{ translateX: -3 }, { translateY: 1 }],
              }}
            >
              {displayCode}
            </ZText>
            <ZText
              weight="extrabold"
              tabular
              style={{
                position: 'absolute',
                fontSize: 64,
                letterSpacing: 6,
                color: 'rgba(251, 113, 133, 0.55)',
                transform: [{ translateX: 3 }, { translateY: -1 }],
              }}
            >
              {displayCode}
            </ZText>
            <ZText
              weight="extrabold"
              tabular
              className="text-foreground"
              style={{ fontSize: 64, letterSpacing: 6 }}
            >
              {displayCode}
            </ZText>
          </View>

          <View className="items-center gap-1.5">
            <ZText weight="extrabold" className="text-xl text-foreground text-center">
              {title}
            </ZText>
            <ZText weight="medium" className="text-xs text-muted text-center leading-4">
              {description}
            </ZText>
          </View>

          <View className="flex-row gap-2.5 w-full pt-1">
            <View className="flex-1">
              <Button
                variant="primary"
                onPress={onHome ?? (() => router.replace('/'))}
              >
                <Home size={14} color="#03150E" />
                <Button.Label>{homeLabel}</Button.Label>
              </Button>
            </View>
            <View className="flex-1">
              <Button
                variant="secondary"
                onPress={onBrowse ?? (() => router.replace('/explore'))}
              >
                <Compass size={14} color="#10B981" />
                <Button.Label>{browseLabel}</Button.Label>
              </Button>
            </View>
          </View>
        </Card.Body>
      </Card>
    </Animated.View>
  );
}
