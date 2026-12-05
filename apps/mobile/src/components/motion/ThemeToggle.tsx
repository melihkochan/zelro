import { Moon, Sun } from 'lucide-react-native';
import React, { useCallback } from 'react';
import { Platform, Pressable } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Uniwind, useUniwind } from 'uniwind';
import { triggerLightHaptic } from '@/lib/haptics';

export type ThemeVariant = 'circle' | 'rectangle' | 'circle-blur' | 'blinds';
export type ThemeStart =
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'bottom-up';

const START_COORDS: Record<ThemeStart, [string, string]> = {
  center: ['50%', '50%'],
  'top-left': ['0%', '0%'],
  'top-right': ['100%', '0%'],
  'bottom-left': ['0%', '100%'],
  'bottom-right': ['100%', '100%'],
  'bottom-up': ['50%', '100%'],
};

function buildViewTransitionCss(variant: ThemeVariant, start: ThemeStart): string {
  const [cx, cy] = START_COORDS[start] ?? ['50%', '100%'];

  if (variant === 'blinds') {
    return `
      ::view-transition-old(root),
      ::view-transition-new(root) {
        animation: none;
        mix-blend-mode: normal;
      }
      ::view-transition-new(root) {
        animation: zelro-vt-blinds 0.52s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes zelro-vt-blinds {
        0% { clip-path: inset(0 0 100% 0); filter: blur(6px); }
        100% { clip-path: inset(0 0 0 0); filter: blur(0px); }
      }
    `;
  }

  if (variant === 'rectangle') {
    return `
      ::view-transition-old(root),
      ::view-transition-new(root) {
        animation: none;
        mix-blend-mode: normal;
      }
      ::view-transition-new(root) {
        animation: zelro-vt-rect 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes zelro-vt-rect {
        0% { clip-path: inset(100% 0 0 0); }
        100% { clip-path: inset(0 0 0 0); }
      }
    `;
  }

  const blurStart = variant === 'circle-blur' ? 'filter: blur(12px);' : '';
  const blurEnd = variant === 'circle-blur' ? 'filter: blur(0px);' : '';

  return `
    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    ::view-transition-new(root) {
      animation: zelro-vt-circle 0.56s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes zelro-vt-circle {
      0% {
        clip-path: circle(0% at ${cx} ${cy});
        ${blurStart}
      }
      100% {
        clip-path: circle(155% at ${cx} ${cy});
        ${blurEnd}
      }
    }
  `;
}

export function useThemeToggle(opts?: {
  variant?: ThemeVariant;
  start?: ThemeStart;
}) {
  const variant = opts?.variant ?? 'circle-blur';
  const start = opts?.start ?? 'top-right';
  const { theme } = useUniwind();
  const isDark = theme === 'dark';

  const setDarkMode = useCallback(
    (nextDark: boolean) => {
      triggerLightHaptic();
      const targetTheme = nextDark ? 'dark' : 'light';

      if (
        Platform.OS === 'web' &&
        typeof document !== 'undefined' &&
        typeof (document as Document & { startViewTransition?: (cb: () => void) => void })
          .startViewTransition === 'function'
      ) {
        let styleEl = document.getElementById('zelro-vt-style') as HTMLStyleElement | null;
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = 'zelro-vt-style';
          document.head.appendChild(styleEl);
        }
        styleEl.textContent = buildViewTransitionCss(variant, start);

        const doc = document as Document & {
          startViewTransition: (cb: () => void) => void;
        };
        doc.startViewTransition(() => {
          Uniwind.setTheme(targetTheme);
        });
        return;
      }

      Uniwind.setTheme(targetTheme);
    },
    [variant, start],
  );

  const toggle = useCallback(() => {
    setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  return { isDark, toggle, setDarkMode };
}

interface ThemeToggleProps {
  variant?: ThemeVariant;
  start?: ThemeStart;
  size?: number;
}

/**
 * Compact header button using View Transition `circle-blur` repaint on Web and instant theme switch on native (beUI ThemeToggle).
 */
export function ThemeToggle({
  variant = 'circle-blur',
  start = 'top-right',
  size = 16,
}: ThemeToggleProps) {
  const { isDark, toggle } = useThemeToggle({ variant, start });

  return (
    <Pressable
      onPress={toggle}
      accessibilityLabel={isDark ? 'Açık moda geç' : 'Karanlık moda geç'}
      className="h-9 w-9 rounded-full bg-surface-secondary border border-border items-center justify-center"
    >
      <Animated.View
        key={isDark ? 'moon' : 'sun'}
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(140)}
      >
        {isDark ? (
          <Sun size={size} color="#FBBF24" />
        ) : (
          <Moon size={size} color="#6366F1" />
        )}
      </Animated.View>
    </Pressable>
  );
}
