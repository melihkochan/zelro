import React, {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export type WaveRevealType = 'vertical' | 'horizontal' | 'center';

export interface WaveRevealProps {
  /** The first screen, shown while `revealed` is false. */
  children: ReactNode;
  /** The screen the wave carries in when `revealed` turns true. */
  revealedContent: ReactNode;
  /** Which screen shows. Flip it to play the wave; flipping it back plays the wave again toward the first screen. */
  revealed: boolean;
  /** Shape of the wave front: a wide arc that travels up or down, a tall arc that travels sideways, or a ring from the centre. Default: "vertical" */
  type?: WaveRevealType;
  /** Element the wave leaves from, such as the confirm button. */
  sourceRef?: RefObject<HTMLElement | null>;
  /** Time the wave takes to cross the screen, in seconds. Gather + linger add ~1.32s. Default: 1.6 */
  duration?: number;
  /** Colours of the wave and edge glow. Default: amber, sky, pink, peach and cyan */
  colors?: string[];
  /** How far the wave swells the screen under it, in px. 0 disables swell. Default: 26 */
  distortion?: number;
  /** Called when a wave finishes, with the `revealed` value it carried in. */
  onRevealComplete?: (revealed: boolean) => void;
}

const DEFAULT_COLORS = ['#ffc915', '#7ec4ff', '#eb64a0', '#ffb07a', '#7fd9ee'];
const AHEAD = 'rgb(255 122 182 / 0.55)';
const BEHIND = 'rgb(90 190 255 / 0.5)';

const GATHER_S = 0.42;
const LINGER_S = 0.9;
const REDUCED_S = 0.2;
const PULL = 0.962;

const SEAM = 24;
const LEAD = 110;
const TAIL = 280;
const OVERSHOOT = 140;
const RIM = 18;
const ARC = 1.45;
const BLUR = 8;
const LENS_FRONT = 0.8;
const DOTS = 26;
const SPARKS = 44;
const SPARK_LIFE_S = 0.9;
const RIPPLE = 18;
const PAD = 24;
const NOISE_PERIOD = 1024;
const NOISE_SPAN = 2048;

type Run = { id: number; target: boolean };
type Dot = { angle: number; reach: number; delay: number; size: number; color: string };
type Spark = { at: number; angle: number; drift: number; size: number; color: string };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const smooth = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};

function makeCubicBezier(p1x: number, p1y: number, p2x: number, p2y: number) {
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let u = x;
    for (let i = 0; i < 6; i++) {
      const dx = sampleX(u) - x;
      if (Math.abs(dx) < 1e-4) break;
      const d = sampleDX(u);
      if (Math.abs(d) < 1e-5) break;
      u -= dx / d;
    }
    return clamp01(sampleY(clamp01(u)));
  };
}

const WAVE_EASE = makeCubicBezier(0.3, 0.1, 0.3, 1);
const EASE_OUT = makeCubicBezier(0.22, 1, 0.36, 1);

let lensMap: string | null = null;
function getLensMap(): string | null {
  if (lensMap || typeof document === 'undefined') return lensMap;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const d = Math.hypot(nx, ny);
      const u = (d - LENS_FRONT) / (d > LENS_FRONT ? 0.07 : 0.17);
      const lift = d < 1 ? Math.exp(-u * u) : 0;
      const ux = d > 0 ? nx / d : 0;
      const uy = d > 0 ? ny / d : 0;
      const i = (y * size + x) * 4;
      image.data[i] = Math.round(128 - 127 * ux * lift);
      image.data[i + 1] = Math.round(128 - 127 * uy * lift);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  lensMap = canvas.toDataURL();
  return lensMap;
}

let noiseMap: string | null = null;
function getNoiseMap(): string | null {
  if (noiseMap || typeof document === 'undefined') return noiseMap;
  const size = NOISE_SPAN / 8;
  const period = NOISE_PERIOD / 8;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  const turn = (Math.PI * 2) / period;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = 0.6 * Math.sin(turn * (x + y) + 1.3) + 0.4 * Math.sin(turn * (2 * x - y) + 4.1);
      const g = 0.6 * Math.sin(turn * (x - y) + 2.2) + 0.4 * Math.sin(turn * (x + 2 * y) + 0.7);
      const i = (y * size + x) * 4;
      image.data[i] = Math.round(Math.min(255, Math.max(0, 128 + 127 * r)));
      image.data[i + 1] = Math.round(Math.min(255, Math.max(0, 128 + 127 * g)));
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  noiseMap = canvas.toDataURL();
  return noiseMap;
}

function loop(colors: string[], times = 1): string {
  const list = colors.length > 0 ? colors : DEFAULT_COLORS;
  return [...Array.from({ length: times }, () => list).flat(), list[0]].join(', ');
}

function ellipseGradient(
  rx: number,
  ry: number,
  ox: number,
  oy: number,
  ax: number,
  stops: [number, string][],
): string {
  const list = stops
    .map(([offset, color]) => `${color} ${Math.max(0, rx + offset * ax).toFixed(1)}px`)
    .join(', ');
  return `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, ${list})`;
}

const a = (alpha: number) => `rgb(0 0 0 / ${alpha})`;

/**
 * 1:1 Web adaptation of beUI WaveReveal:
 * 3-phase gather anticipation -> rippled lens-distorted colorful wave sweep -> lingering prismatic rim glow.
 */
export function WaveReveal({
  children,
  revealedContent,
  revealed,
  type = 'vertical',
  sourceRef,
  duration = 1.6,
  colors = DEFAULT_COLORS,
  distortion = 26,
  onRevealComplete,
}: WaveRevealProps) {
  const filterId = `wave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const [shown, setShown] = useState(revealed);
  const [run, setRun] = useState<Run | null>(null);
  const prevRevealedRef = useRef(revealed);

  useEffect(() => {
    if (prevRevealedRef.current === revealed) return;
    prevRevealedRef.current = revealed;
    setRun((current) => ({ id: (current?.id ?? 0) + 1, target: revealed }));
  }, [revealed]);

  const target = run ? run.target : shown;

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const blurLayerRef = useRef<HTMLDivElement>(null);
  const bandLayerRef = useRef<HTMLDivElement>(null);
  const coreLayerRef = useRef<HTMLDivElement>(null);
  const rimLayerRef = useRef<HTMLDivElement>(null);
  const hairLayerRef = useRef<HTMLDivElement>(null);
  const gatherOrbRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<SVGFEImageElement>(null);
  const displaceRefs = useRef<(SVGFEDisplacementMapElement | null)[]>([null, null, null]);
  const noiseRef = useRef<SVGFEImageElement>(null);

  const pressRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const dotsRef = useRef<Dot[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const completeRef = useRef(onRevealComplete);
  const colorsRef = useRef(colors);
  completeRef.current = onRevealComplete;
  colorsRef.current = colors;

  const [map, setMap] = useState<string | null>(null);
  const [noise, setNoise] = useState<string | null>(null);
  useEffect(() => {
    setMap(getLensMap());
    setNoise(getNoiseMap());
  }, []);

  const paletteList = colors.length > 0 ? colors : DEFAULT_COLORS;
  const palette = loop(paletteList);
  const doubled = loop(paletteList, 2);
  const gatherFill = `radial-gradient(circle, rgb(255 255 255 / 0.9) 0%, ${paletteList[0]} 22%, ${paletteList[2] ?? paletteList[0]} 42%, transparent 70%)`;

  useLayoutEffect(() => {
    if (!run) return;
    const stage = stageRef.current;
    const root = rootRef.current;
    if (!stage || !root) return;

    const rect = stage.getBoundingClientRect();
    const width = stage.offsetWidth || Math.max(1, rect.width);
    const height = stage.offsetHeight || Math.max(1, rect.height);
    const zoom = rect.width > 0 ? width / rect.width : 1;

    let ox = type === 'horizontal' ? 0 : width / 2;
    let oy = type === 'vertical' ? height : height / 2;
    const source = sourceRef?.current;
    const press = pressRef.current;
    if (type !== 'center' && source) {
      const box = source.getBoundingClientRect();
      ox = (box.left + box.width / 2 - rect.left) * zoom;
      oy = (box.top + box.height / 2 - rect.top) * zoom;
    } else if (type !== 'center' && press && performance.now() - press.at < 1500) {
      ox = (press.x - rect.left) * zoom;
      oy = (press.y - rect.top) * zoom;
    }
    pressRef.current = null;

    const ax = type === 'vertical' ? ARC : 1;
    const ay = type === 'horizontal' ? ARC : 1;
    let far = 0;
    const corners: readonly [number, number][] = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ];
    for (const [cx, cy] of corners) {
      far = Math.max(far, Math.hypot((cx - ox) / ax, (cy - oy) / ay));
    }
    const reach = far + OVERSHOOT;

    dotsRef.current = Array.from({ length: DOTS }, (_, index) => ({
      angle: (index / DOTS) * Math.PI * 2 + Math.random() * 0.4,
      reach: 46 + Math.random() * 90,
      delay: Math.random() * GATHER_S * 0.45,
      size: 1.2 + Math.random() * 1.1,
      color: paletteList[index % paletteList.length] ?? '#ffc915',
    }));

    sparksRef.current = Array.from({ length: SPARKS }, (_, index) => ({
      at: GATHER_S + Math.random() * duration * 0.7,
      angle: Math.random() * Math.PI * 2,
      drift: 14 + Math.random() * 30,
      size: 0.9 + Math.random() * 1.2,
      color:
        index % 3 === 0
          ? '#ffffff'
          : (paletteList[index % paletteList.length] ?? '#ffc915'),
    }));

    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    root.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;

    const finish = () => {
      if (rootRef.current) rootRef.current.style.transform = 'scale(1)';
      displaceRefs.current.forEach((node) => node?.setAttribute('scale', '0'));
      setShown(run.target);
      setRun((current) => (current?.id === run.id ? null : current));
      completeRef.current?.(run.target);
    };

    const incomingLayer = layerRefs.current[run.target ? 1 : 0];
    const outgoingLayer = layerRefs.current[run.target ? 0 : 1];

    let rafId = 0;
    const startedAt = performance.now();
    const totalDurationS = reduce ? REDUCED_S : GATHER_S + duration + LINGER_S;
    const distortActive = !reduce && distortion > 0 && map !== null;

    const frame = (now: number) => {
      const time = Math.min(totalDurationS, (now - startedAt) / 1000);

      if (reduce) {
        const f = clamp01(time / REDUCED_S);
        if (incomingLayer) {
          incomingLayer.style.opacity = String(f);
          incomingLayer.style.maskImage = 'none';
          incomingLayer.style.webkitMaskImage = 'none';
        }
        if (outgoingLayer) {
          outgoingLayer.style.opacity = String(1 - f);
          outgoingLayer.style.maskImage = 'none';
          outgoingLayer.style.webkitMaskImage = 'none';
        }
        if (time >= totalDurationS) {
          finish();
          return;
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      // Card anticipation pull & spring release
      let scaleVal = 1;
      if (time < GATHER_S) {
        scaleVal = 1 + (PULL - 1) * EASE_OUT(time / GATHER_S);
      } else {
        const dt = time - GATHER_S;
        const spring = 1 - Math.exp(-9.5 * dt) * Math.cos(14 * dt);
        scaleVal = PULL + (1 - PULL) * spring;
      }
      if (rootRef.current) {
        rootRef.current.style.transform = `scale(${scaleVal.toFixed(5)})`;
      }

      const prog = clamp01((time - GATHER_S) / duration);
      const front = WAVE_EASE(prog);
      const radius = Math.max(0.5, front * reach);
      const rx = radius * ax;
      const ry = radius * ay;
      const released = smooth(GATHER_S, GATHER_S + 0.14, time);
      const bandOpacity = released * (1 - smooth(0.62, 1, prog));
      const coreOpacity = bandOpacity * smooth(24, 110, radius);
      const energy = released * (1 - smooth(0.45, 1, prog));
      const rimOpacity = released * (1 - smooth(0, LINGER_S, time - GATHER_S - duration));
      const gatherOpacity =
        0.58 * smooth(0, GATHER_S, time) * (1 - smooth(GATHER_S, GATHER_S + 0.3, time));
      const gatherScale = 0.55 + 0.45 * smooth(0, GATHER_S, time);

      const shape = (stops: [number, string][], pad = 0) =>
        ellipseGradient(rx, ry, ox + pad, oy + pad, ax, stops);

      const inMask = shape([
        [-SEAM, '#000'],
        [0, 'transparent'],
      ]);
      const outMask = shape([
        [-SEAM, 'transparent'],
        [0, '#000'],
      ]);

      if (incomingLayer) {
        incomingLayer.style.opacity = '1';
        incomingLayer.style.maskImage = inMask;
        incomingLayer.style.webkitMaskImage = inMask;
      }
      if (outgoingLayer) {
        outgoingLayer.style.opacity = '1';
        outgoingLayer.style.maskImage = outMask;
        outgoingLayer.style.webkitMaskImage = outMask;
      }

      const blurMask = shape([
        [-320, a(0)],
        [-230, a(0.2)],
        [-110, a(0.7)],
        [0, a(1)],
        [40, a(0.55)],
        [95, a(0)],
      ]);
      if (blurLayerRef.current) {
        blurLayerRef.current.style.opacity = String(bandOpacity);
        blurLayerRef.current.style.maskImage = blurMask;
        blurLayerRef.current.style.webkitMaskImage = blurMask;
      }

      const bandMask = `${shape(
        [
          [-TAIL, a(0)],
          [-TAIL * 0.72, a(0.14)],
          [-TAIL * 0.42, a(0.45)],
          [-TAIL * 0.14, a(0.84)],
          [0, a(0.97)],
          [LEAD * 0.22, a(0.6)],
          [LEAD * 0.58, a(0.2)],
          [LEAD, a(0)],
        ],
        PAD,
      )}, radial-gradient(closest-side at 50% 50%, ${a(0.62)} 35%, #000 100%)`;

      const tints = shape(
        [
          [-160, 'transparent'],
          [-84, BEHIND],
          [-24, 'transparent'],
          [8, 'transparent'],
          [32, AHEAD],
          [84, 'transparent'],
        ],
        PAD,
      );

      if (bandLayerRef.current) {
        const flow = ((time * 9) % 100).toFixed(2);
        let fill: string;
        if (type === 'center') {
          fill = `${tints}, conic-gradient(from ${(time * 40).toFixed(1)}deg at ${(ox + PAD).toFixed(1)}px ${(oy + PAD).toFixed(1)}px, ${palette})`;
        } else {
          const along = type === 'vertical' ? '90deg' : '180deg';
          const place = type === 'vertical' ? `${flow}% 0 / 200% 100%` : `0 ${flow}% / 100% 200%`;
          fill = `${tints}, linear-gradient(${along}, ${doubled}) ${place}`;
        }
        bandLayerRef.current.style.background = fill;
        bandLayerRef.current.style.maskImage = bandMask;
        bandLayerRef.current.style.webkitMaskImage = bandMask;
        bandLayerRef.current.style.opacity = String(bandOpacity);
      }

      const coreMask = shape(
        [
          [-36, a(0)],
          [-10, a(0.55)],
          [2, a(0.8)],
          [14, a(0)],
        ],
        PAD,
      );
      if (coreLayerRef.current) {
        coreLayerRef.current.style.maskImage = coreMask;
        coreLayerRef.current.style.webkitMaskImage = coreMask;
        coreLayerRef.current.style.opacity = String(coreOpacity);
      }

      const reached = shape([
        [LEAD * 0.25, '#000'],
        [LEAD * 0.7, 'transparent'],
      ]);
      const rimFill = `conic-gradient(from ${(time * 55).toFixed(1)}deg at 50% 50%, ${palette})`;
      const lumps = `conic-gradient(from ${(-time * 25).toFixed(1)}deg at 50% 50%, ${a(0.35)}, #000 10%, ${a(0.5)} 24%, #000 41%, ${a(0.3)} 57%, #000 73%, ${a(0.55)} 86%, ${a(0.35)})`;
      const rimMask = `${reached}, ${lumps}, linear-gradient(to right, #000, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), #000), linear-gradient(to bottom, #000, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), #000)`;

      if (rimLayerRef.current) {
        rimLayerRef.current.style.background = rimFill;
        rimLayerRef.current.style.maskImage = rimMask;
        rimLayerRef.current.style.webkitMaskImage = rimMask;
        rimLayerRef.current.style.opacity = String(rimOpacity);
      }

      if (hairLayerRef.current) {
        const hairFill = `linear-gradient(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.6)), ${rimFill}`;
        const hairMask = `${reached}, linear-gradient(#000, #000), linear-gradient(#000, #000)`;
        hairLayerRef.current.style.background = hairFill;
        hairLayerRef.current.style.maskImage = hairMask;
        hairLayerRef.current.style.webkitMaskImage = hairMask;
        hairLayerRef.current.style.opacity = String(rimOpacity);
      }

      if (gatherOrbRef.current) {
        gatherOrbRef.current.style.left = `${ox.toFixed(1)}px`;
        gatherOrbRef.current.style.top = `${oy.toFixed(1)}px`;
        gatherOrbRef.current.style.opacity = String(gatherOpacity);
        gatherOrbRef.current.style.transform = `translate(-50%, -50%) scale(${gatherScale.toFixed(3)})`;
      }

      if (distortActive) {
        const img = imageRef.current;
        const wLens = Math.max(1, (rx * 2) / LENS_FRONT);
        const hLens = Math.max(1, (ry * 2) / LENS_FRONT);
        if (img) {
          img.setAttribute('x', String(ox - wLens / 2));
          img.setAttribute('y', String(oy - hLens / 2));
          img.setAttribute('width', String(wLens));
          img.setAttribute('height', String(hLens));
        }
        const strength = energy * distortion * 2;
        displaceRefs.current.forEach((node, index) => {
          node?.setAttribute('scale', String(strength * (0.72 + index * 0.28)));
        });
      }

      if (noiseRef.current) {
        noiseRef.current.setAttribute('x', String(-((time * 70) % NOISE_PERIOD)));
        noiseRef.current.setAttribute('y', String(-((time * 40) % NOISE_PERIOD)));
      }

      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (c && ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        const dpr = c.width / Math.max(1, c.offsetWidth || width);

        for (const spark of sparksRef.current) {
          const age = time - spark.at;
          if (age <= 0 || age >= SPARK_LIFE_S) continue;
          const born = WAVE_EASE(clamp01((spark.at - GATHER_S) / duration)) * reach;
          const out = born + spark.drift * (1 - Math.exp(-age * 3));
          const sx = ox + Math.cos(spark.angle) * out * ax;
          const sy = oy + Math.sin(spark.angle) * out * ay;
          ctx.globalAlpha = Math.sin(Math.PI * (age / SPARK_LIFE_S)) * 0.9;
          ctx.fillStyle = spark.color;
          ctx.beginPath();
          ctx.arc(
            sx * dpr,
            sy * dpr,
            spark.size * dpr * (1 - (age / SPARK_LIFE_S) * 0.5),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }

        if (time <= GATHER_S + 0.1) {
          for (const dot of dotsRef.current) {
            const span = Math.max(0.01, GATHER_S - dot.delay);
            const k = clamp01((time - dot.delay) / span);
            if (k <= 0) continue;
            const eased = 1 - (1 - k) ** 3;
            const distance = dot.reach * (1 - eased);
            const dx = ox + Math.cos(dot.angle) * distance * ax;
            const dy = oy + Math.sin(dot.angle) * distance * ay;
            ctx.globalAlpha =
              Math.sin(Math.PI * k) * (1 - smooth(GATHER_S, GATHER_S + 0.1, time));
            ctx.fillStyle = dot.color;
            ctx.beginPath();
            ctx.arc(dx * dpr, dy * dpr, dot.size * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (time >= totalDurationS) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (rootRef.current) rootRef.current.style.transform = 'scale(1)';
    };
  }, [run, type, sourceRef, duration, distortion, reduce, map, palette, doubled]);

  const renderLayer = (index: 0 | 1, content: ReactNode) => {
    const isTarget = (index === 1) === target;
    const visible = isTarget || run !== null;
    return (
      <div
        ref={(node) => {
          layerRefs.current[index] = node;
          if (node) {
            if (!isTarget) {
              node.setAttribute('inert', '');
            } else {
              node.removeAttribute('inert');
            }
          }
        }}
        aria-hidden={isTarget ? undefined : true}
        style={{
          gridArea: '1 / 1',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          visibility: visible ? 'visible' : 'hidden',
          pointerEvents: isTarget && run === null ? 'auto' : 'none',
          maskImage: run ? undefined : 'none',
          WebkitMaskImage: run ? undefined : 'none',
          opacity: run ? undefined : isTarget ? 1 : 0,
        }}
      >
        {content}
      </div>
    );
  };

  const wave = run !== null && !reduce;
  const distort = !reduce && distortion > 0 && map !== null && run !== null;

  return (
    <div
      ref={rootRef}
      onPointerDownCapture={(e) => {
        pressRef.current = { x: e.clientX, y: e.clientY, at: performance.now() };
      }}
      style={{
        position: 'relative',
        isolation: 'isolate',
        overflow: 'hidden',
        borderRadius: 28,
        willChange: run ? 'transform' : undefined,
      }}
    >
      <div
        ref={stageRef}
        style={{
          display: 'grid',
          alignItems: 'stretch',
          filter: distort ? `url(#${filterId})` : undefined,
        }}
      >
        {renderLayer(0, children)}
        {renderLayer(1, revealedContent)}
      </div>

      {wave ? (
        <div
          aria-hidden="true"
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
          }}
        >
          {/* Backdrop blur band under the wave front */}
          <div
            ref={blurLayerRef}
            style={{
              position: 'absolute',
              inset: 0,
              backdropFilter: `blur(${BLUR}px)`,
              WebkitBackdropFilter: `blur(${BLUR}px)`,
              opacity: 0,
            }}
          />

          {/* Rippled multi-color aurora band + white crest core */}
          <div
            style={{
              position: 'absolute',
              inset: -PAD,
              filter: noise ? `url(#${filterId}-ripple)` : undefined,
            }}
          >
            <div
              ref={bandLayerRef}
              style={
                {
                  position: 'absolute',
                  inset: 0,
                  maskComposite: 'intersect',
                  WebkitMaskComposite: 'source-in',
                  opacity: 0,
                } as React.CSSProperties
              }
            />
            <div
              ref={coreLayerRef}
              style={{
                position: 'absolute',
                inset: 0,
                background: '#ffffff',
                opacity: 0,
              }}
            />
          </div>

          {/* Lingering uneven prismatic rim glow + hairline edge */}
          <div
            ref={rimLayerRef}
            style={
              {
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                maskComposite: 'intersect, intersect, add',
                opacity: 0,
              } as React.CSSProperties
            }
          />
          <div
            ref={hairLayerRef}
            style={
              {
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                padding: '1.5px',
                maskClip: 'border-box, content-box, border-box',
                WebkitMaskClip: 'border-box, content-box, border-box',
                maskComposite: 'intersect, exclude',
                opacity: 0,
              } as React.CSSProperties
            }
          />

          {/* Light orb gathering at touch / button point */}
          <div
            ref={gatherOrbRef}
            style={{
              position: 'absolute',
              width: 112,
              height: 112,
              borderRadius: 9999,
              filter: 'blur(10px)',
              background: gatherFill,
              opacity: 0,
              transform: 'translate(-50%, -50%) scale(0.55)',
            }}
          />

          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
            }}
          />
        </div>
      ) : null}

      {map ? (
        <svg
          aria-hidden="true"
          focusable="false"
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            width: 0,
            height: 0,
          }}
        >
          {noise ? (
            <filter
              id={`${filterId}-ripple`}
              x="0"
              y="0"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                ref={noiseRef}
                href={noise}
                width={NOISE_SPAN}
                height={NOISE_SPAN}
                preserveAspectRatio="none"
                result="noise"
              />
              <feFlood floodColor="rgb(128, 128, 128)" result="still" />
              <feComposite in="noise" in2="still" operator="over" result="ripple" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="ripple"
                scale={RIPPLE * 2}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          ) : null}

          <filter
            id={filterId}
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feFlood floodColor="rgb(128, 128, 128)" result="flat" />
            <feImage ref={imageRef} href={map} preserveAspectRatio="none" result="lens" />
            <feComposite in="lens" in2="flat" operator="over" result="map" />
            {(['r', 'g', 'b'] as const).map((channel, index) => (
              <feDisplacementMap
                key={channel}
                ref={(node) => {
                  displaceRefs.current[index] = node;
                }}
                in="SourceGraphic"
                in2="map"
                scale={0}
                xChannelSelector="R"
                yChannelSelector="G"
                result={`shift-${channel}`}
              />
            ))}
            <feColorMatrix
              in="shift-r"
              values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"
              result="only-r"
            />
            <feColorMatrix
              in="shift-g"
              values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"
              result="only-g"
            />
            <feColorMatrix
              in="shift-b"
              values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"
              result="only-b"
            />
            <feBlend in="only-r" in2="only-g" mode="screen" result="rg" />
            <feBlend in="rg" in2="only-b" mode="screen" />
          </filter>
        </svg>
      ) : null}
    </div>
  );
}
