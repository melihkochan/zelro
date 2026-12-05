import React, { useEffect, useMemo, useRef } from 'react';
import { Platform, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';
import { encode } from 'uqr';

export type QrCodeVariant = 'swarm' | 'ripple' | 'scan' | 'smoke';

export interface QrCodeOrigin {
  x: number;
  y: number;
}

export interface AnimatedQrCodeProps {
  value: string;
  shown: boolean;
  variant?: QrCodeVariant;
  size?: number;
  origin?: QrCodeOrigin;
  ink?: string;
  paper?: string;
  onSettled?: (shown: boolean) => void;
  accessibilityLabel?: string;
}

function isFinderCell(r: number, c: number, matrixSize: number): boolean {
  const topLeft = r < 7 && c < 7;
  const topRight = r < 7 && c >= matrixSize - 7;
  const bottomLeft = r >= matrixSize - 7 && c < 7;
  return topLeft || topRight || bottomLeft;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Animated rounded-dot QR code (beUI QR Code) built on real `uqr` matrix encoding.
 * Web renders high-DPI canvas with Swarm/Ripple/Scan/Smoke animations + reverse collapse.
 * Native renders sharp concentric SVG finder eyes + rounded dots with Reanimated arrival.
 */
export function AnimatedQrCode({
  value,
  shown,
  variant = 'swarm',
  size = 220,
  origin,
  ink = '#0A0A0A',
  paper = '#FFFFFF',
  onSettled,
  accessibilityLabel,
}: AnimatedQrCodeProps) {
  const matrix = useMemo(() => encode(value || 'zelro', { ecc: 'M' }), [value]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(shown ? 0 : 0);
  const settledCallbackRef = useRef(onSettled);
  settledCallbackRef.current = onSettled;

  // Native fallback animation values
  const nativeProgress = useSharedValue(shown ? 1 : 0);

  useEffect(() => {
    nativeProgress.value = shown
      ? withSpring(1, { damping: 16, stiffness: 175, mass: 0.9 })
      : withTiming(0, { duration: 240, easing: Easing.inOut(Easing.cubic) });
  }, [shown, variant, nativeProgress]);

  const nativeAnimStyle = useAnimatedStyle(() => {
    const p = nativeProgress.value;
    if (variant === 'scan') {
      return {
        opacity: p,
        transform: [{ translateY: (1 - p) * -18 }, { scale: 0.92 + p * 0.08 }],
      };
    }
    if (variant === 'smoke') {
      return {
        opacity: p,
        transform: [{ translateY: (1 - p) * 20 }, { scale: 0.9 + p * 0.1 }],
      };
    }
    return {
      opacity: p,
      transform: [{ scale: 0.78 + p * 0.22 }],
    };
  });

  // High-DPI animated HTML5 Canvas loop for Web
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 2 : 2;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const quietModules = 2;
    const totalModules = matrix.size + quietModules * 2;
    const cellSize = size / totalModules;

    const ox = (origin?.x ?? (variant === 'ripple' ? 0.5 : 0.5)) * size;
    const oy = (origin?.y ?? (variant === 'ripple' ? 0.5 : 0.95)) * size;

    // Collect non-finder dots
    const dots: Array<{ r: number; c: number; x: number; y: number; dist: number; seed: number }> = [];
    for (let r = 0; r < matrix.size; r++) {
      for (let c = 0; c < matrix.size; c++) {
        if (!matrix.data[r]?.[c] || isFinderCell(r, c, matrix.size)) continue;
        const x = (c + quietModules + 0.5) * cellSize;
        const y = (r + quietModules + 0.5) * cellSize;
        const dist = Math.hypot(x - ox, y - oy) / (size * 1.15);
        const seed = ((r * 31 + c * 17) % 97) / 97;
        dots.push({ r, c, x, y, dist, seed });
      }
    }

    const finderOrigins = [
      { mr: 0, mc: 0 },
      { mr: 0, mc: matrix.size - 7 },
      { mr: matrix.size - 7, mc: 0 },
    ].map(({ mr, mc }) => ({
      x: (mc + quietModules) * cellSize,
      y: (mr + quietModules) * cellSize,
      w: 7 * cellSize,
      cx: (mc + quietModules + 3.5) * cellSize,
      cy: (mr + quietModules + 3.5) * cellSize,
      dist:
        Math.hypot(
          (mc + quietModules + 3.5) * cellSize - ox,
          (mr + quietModules + 3.5) * cellSize - oy,
        ) /
        (size * 1.15),
    }));

    const target = shown ? 1 : 0;
    let rafId = 0;
    let lastTime = performance.now();
    let settledSent = false;

    const drawEye = (
      x: number,
      y: number,
      w: number,
      t: number,
    ) => {
      if (t <= 0.01) return;
      const cx = x + w / 2;
      const cy = y + w / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(t, t);
      ctx.translate(-cx, -cy);
      ctx.globalAlpha = clamp01(t);

      // Outer ink ring (7x7)
      ctx.fillStyle = ink;
      drawRoundedRect(ctx, x, y, w, w, cellSize * 1.55);
      ctx.fill();

      // Inner paper ring (5x5)
      ctx.fillStyle = paper;
      drawRoundedRect(
        ctx,
        x + cellSize,
        y + cellSize,
        cellSize * 5,
        cellSize * 5,
        cellSize * 1.05,
      );
      ctx.fill();

      // Core 3x3 eye
      ctx.fillStyle = ink;
      drawRoundedRect(
        ctx,
        x + cellSize * 2,
        y + cellSize * 2,
        cellSize * 3,
        cellSize * 3,
        cellSize * 0.72,
      );
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const speed = shown ? 1.18 : 1.75;
      const cur = progressRef.current;
      if (Math.abs(cur - target) > 0.002) {
        progressRef.current =
          cur < target
            ? Math.min(target, cur + dt * speed)
            : Math.max(target, cur - dt * speed);
      } else {
        progressRef.current = target;
        if (!settledSent) {
          settledSent = true;
          settledCallbackRef.current?.(shown);
        }
      }

      const p = progressRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Paper card background
      ctx.fillStyle = paper;
      drawRoundedRect(ctx, 0, 0, size, size, 22);
      ctx.fill();

      // Variant sweep overlays
      if (variant === 'ripple' && p > 0.02 && p < 0.96) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox, oy, p * size * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (variant === 'scan' && p > 0.02 && p < 0.97) {
        const scanY = p * size;
        const grad = ctx.createLinearGradient(0, scanY - 22, 0, scanY + 6);
        grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
        grad.addColorStop(0.75, 'rgba(16, 185, 129, 0.35)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0.85)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, scanY - 22, size, 28);
      }

      // Draw finder eyes
      for (const eye of finderOrigins) {
        const threshold =
          variant === 'scan'
            ? eye.cy / size
            : variant === 'smoke'
              ? 1 - eye.cy / size
              : eye.dist * 0.7;
        const localT = clamp01((p - threshold * 0.55) / 0.45);
        const eased = easeOutBack(localT);
        let drawX = eye.x;
        let drawY = eye.y;
        if (variant === 'swarm') {
          drawX = ox - eye.w / 2 + (eye.x - (ox - eye.w / 2)) * clamp01(eased);
          drawY = oy - eye.w / 2 + (eye.y - (oy - eye.w / 2)) * clamp01(eased);
        }
        drawEye(drawX, drawY, eye.w, clamp01(eased));
      }

      // Draw data dots
      const dotR = cellSize * 0.43;
      ctx.fillStyle = ink;

      for (const d of dots) {
        const order =
          variant === 'scan'
            ? d.y / size
            : variant === 'smoke'
              ? 1 - d.y / size
              : d.dist * 0.72 + d.seed * 0.14;
        const local = clamp01((p - order * 0.58) / 0.42);
        if (local <= 0.01) continue;

        let px = d.x;
        let py = d.y;
        let r = dotR;
        let alpha = local;

        if (variant === 'swarm') {
          const curve = Math.sin(local * Math.PI) * (d.seed - 0.5) * 34;
          px = ox + (d.x - ox) * easeOutBack(clamp01(local)) + curve;
          py = oy + (d.y - oy) * easeOutBack(clamp01(local)) - Math.sin(local * Math.PI) * 16;
          r = dotR * (0.45 + 0.55 * local);
        } else if (variant === 'ripple') {
          r = dotR * easeOutBack(local);
        } else if (variant === 'scan') {
          py = d.y - (1 - local) * 12;
          r = dotR * (0.5 + 0.5 * local);
        } else if (variant === 'smoke') {
          const curl = Math.sin((1 - local) * Math.PI * 2 + d.seed * 6) * (1 - local) * 18;
          px = d.x + curl;
          py = d.y + (1 - local) * 32;
          r = dotR * (1.55 - 0.55 * local);
          alpha = Math.pow(local, 0.85);
        }

        ctx.globalAlpha = clamp01(alpha);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (progressRef.current !== target) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [matrix, shown, variant, size, origin?.x, origin?.y, ink, paper]);

  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: 22,
          overflow: 'hidden',
          backgroundColor: paper,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        accessibilityLabel={accessibilityLabel ?? (shown ? value : 'Gizli QR Kodu')}
      >
        <canvas
          ref={canvasRef}
          style={{ width: size, height: size, display: 'block' }}
        />
      </View>
    );
  }

  // Native iOS / Android SVG Scannable QR with Reanimated arrival
  const quietModules = 2;
  const totalModules = matrix.size + quietModules * 2;
  const cell = size / totalModules;
  const finderCoords = [
    { mr: 0, mc: 0 },
    { mr: 0, mc: matrix.size - 7 },
    { mr: matrix.size - 7, mc: 0 },
  ];

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: 22,
          overflow: 'hidden',
          backgroundColor: paper,
        },
        nativeAnimStyle,
      ]}
      accessibilityLabel={accessibilityLabel ?? value}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} rx={22} fill={paper} />
        {finderCoords.map(({ mr, mc }, idx) => {
          const x = (mc + quietModules) * cell;
          const y = (mr + quietModules) * cell;
          return (
            <React.Fragment key={`eye-${idx}`}>
              <Rect
                x={x}
                y={y}
                width={cell * 7}
                height={cell * 7}
                rx={cell * 1.5}
                fill={ink}
              />
              <Rect
                x={x + cell}
                y={y + cell}
                width={cell * 5}
                height={cell * 5}
                rx={cell * 1.0}
                fill={paper}
              />
              <Rect
                x={x + cell * 2}
                y={y + cell * 2}
                width={cell * 3}
                height={cell * 3}
                rx={cell * 0.7}
                fill={ink}
              />
            </React.Fragment>
          );
        })}

        {matrix.data.map((row, r) =>
          row.map((on, c) => {
            if (!on || isFinderCell(r, c, matrix.size)) return null;
            return (
              <Circle
                key={`${r}-${c}`}
                cx={(c + quietModules + 0.5) * cell}
                cy={(r + quietModules + 0.5) * cell}
                r={cell * 0.42}
                fill={ink}
              />
            );
          }),
        )}
      </Svg>
    </Animated.View>
  );
}
