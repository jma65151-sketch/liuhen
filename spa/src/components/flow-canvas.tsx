import { useEffect, useRef } from "react";
import { colorAt, getPalette, seedHex, type RGB } from "@/lib/palettes";
import { createNoise, type Noise3 } from "@/lib/simplex";

const COLOR_STEPS = 24;

type RegisterExport = (fn: (() => void) | null) => void;

type FlowCanvasProps = {
  seed: number;
  paletteId: string;
  speed: number;
  trail: number;
  paused: boolean;
  registerExport: RegisterExport;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fbm(noise: Noise3, x: number, y: number, z: number) {
  return noise(x, y, z) * 0.68 + noise(x * 2.05 + 4.2, y * 2.05 + 1.7, z * 1.15) * 0.32;
}

export function FlowCanvas({
  seed,
  paletteId,
  speed,
  trail,
  paused,
  registerExport,
}: FlowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speed);
  const trailRef = useRef(trail);
  const pausedRef = useRef(paused);
  const pointerRef = useRef({ x: 0, y: 0, down: false });

  speedRef.current = speed;
  trailRef.current = trail;
  pausedRef.current = paused;

  useEffect(() => {
    const exportPng = () => {
      const node = canvasRef.current;
      if (!node) return;
      node.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `流痕-${seedHex(seed)}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1600);
      }, "image/png");
    };
    registerExport(exportPng);
    return () => registerExport(null);
  }, [registerExport, seed]);

  useEffect(() => {
    const canvasNode = canvasRef.current;
    if (!canvasNode) return;
    const canvas: HTMLCanvasElement = canvasNode;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;
    const ctx = context;

    const palette = getPalette(paletteId);
    const noise = createNoise(seed);
    const rand = mulberry32(seed ^ 0x9e3779b9);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bg = palette.bg;
    const colors: RGB[] = [];
    for (let i = 0; i < COLOR_STEPS; i++) colors.push(colorAt(palette.stops, i / COLOR_STEPS));

    let raf = 0;
    let running = true;
    let time = ((seed >>> 0) % 997) / 80;
    let last = performance.now();
    let width = 1;
    let height = 1;
    let dpr = 1;
    let cell = 16;
    let cols = 1;
    let rows = 1;
    let field = new Float32Array(2);
    let count = 0;
    let x = new Float32Array(0);
    let y = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let tint = new Float32Array(0);
    let life = new Float32Array(0);
    let spark = new Uint8Array(0);
    let coreBuckets: Float32Array[] = [];
    let sparkBuckets: Float32Array[] = [];
    let coreN = new Int32Array(COLOR_STEPS);
    let sparkN = new Int32Array(COLOR_STEPS);
    let fieldFrame = 0;

    function paintBackground(alpha = 1) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle =
        alpha >= 1
          ? `rgb(${bg[0]},${bg[1]},${bg[2]})`
          : `rgba(${bg[0]},${bg[1]},${bg[2]},${alpha})`;
      ctx.fillRect(0, 0, width, height);
    }

    function sample(pxs: number, pys: number): [number, number] {
      const gx = pxs / cell;
      const gy = pys / cell;
      const x0 = Math.max(0, Math.min(cols - 1, Math.floor(gx)));
      const y0 = Math.max(0, Math.min(rows - 1, Math.floor(gy)));
      const x1 = Math.min(cols - 1, x0 + 1);
      const y1 = Math.min(rows - 1, y0 + 1);
      const tx = Math.max(0, Math.min(1, gx - Math.floor(gx)));
      const ty = Math.max(0, Math.min(1, gy - Math.floor(gy)));
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const i00 = (y0 * cols + x0) * 2;
      const i10 = (y0 * cols + x1) * 2;
      const i01 = (y1 * cols + x0) * 2;
      const i11 = (y1 * cols + x1) * 2;
      const ax = field[i00]! + (field[i10]! - field[i00]!) * sx;
      const bx = field[i01]! + (field[i11]! - field[i01]!) * sx;
      const ay = field[i00 + 1]! + (field[i10 + 1]! - field[i00 + 1]!) * sx;
      const by = field[i01 + 1]! + (field[i11 + 1]! - field[i01 + 1]!) * sx;
      return [ax + (bx - ax) * sy, ay + (by - ay) * sy];
    }

    function respawn(i: number, scattered: boolean) {
      if (scattered) {
        x[i] = rand() * width;
        y[i] = rand() * height;
      } else {
        const edge = rand();
        const band = 0.06;
        if (edge < 0.25) {
          x[i] = rand() * width;
          y[i] = rand() * height * band;
        } else if (edge < 0.5) {
          x[i] = rand() * width;
          y[i] = height - rand() * height * band;
        } else if (edge < 0.75) {
          x[i] = rand() * width * band;
          y[i] = rand() * height;
        } else {
          x[i] = width - rand() * width * band;
          y[i] = rand() * height;
        }
      }
      const flow = sample(x[i]!, y[i]!);
      vx[i] = flow[0];
      vy[i] = flow[1];
      tint[i] = rand();
      life[i] = 420 + rand() * 900;
      spark[i] = rand() > 0.9 ? 1 : 0;
    }

    function updateField() {
      const freq = 1.2 + ((seed >>> 0) % 1000) / 1000 * 1.25;
      const aspect = height / Math.max(1, width);
      const rot = time * 0.045;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const nx = gx / Math.max(1, cols - 1) - 0.5;
          const ny = gy / Math.max(1, rows - 1) - 0.5;
          const rx = nx * cs - ny * sn + 0.5;
          const ry = (nx * sn + ny * cs) * aspect + 0.5;
          const n = fbm(noise, rx * freq, ry * freq, time);
          const angle = n * Math.PI * 2;
          const energy = 0.58 + 0.62 * (0.5 + 0.5 * Math.max(-1, Math.min(1, n)));
          const i = (gy * cols + gx) * 2;
          field[i] = Math.cos(angle) * energy;
          field[i + 1] = Math.sin(angle) * energy;
        }
      }
    }

    function strokeBuckets(
      buckets: Float32Array[],
      counts: Int32Array,
      alpha: number,
      widthPx: number,
    ) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = widthPx;
      for (let c = 0; c < COLOR_STEPS; c++) {
        const n = counts[c] ?? 0;
        if (n <= 0) continue;
        const buf = buckets[c];
        const col = colors[c];
        if (!buf || !col) continue;
        ctx.beginPath();
        ctx.strokeStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
        for (let i = 0; i < n; i++) {
          const o = i * 4;
          ctx.moveTo(buf[o]!, buf[o + 1]!);
          ctx.lineTo(buf[o + 2]!, buf[o + 3]!);
        }
        ctx.stroke();
      }
    }

    function step(dt: number) {
      const motion = reduced ? 0.35 : 1;
      time += 0.00062 * dt * motion;
      fieldFrame += 1;
      if (fieldFrame % 2 === 0) updateField();

      const trailNow = Math.max(0, Math.min(1, trailRef.current));
      const fade = 0.09 * Math.pow(0.042, trailNow);
      paintBackground(fade);

      const stepPx = 1.22 * speedRef.current * dpr * dt * motion;
      const pointer = pointerRef.current;
      const radius = Math.min(width, height) * 0.26;
      coreN.fill(0);
      sparkN.fill(0);

      for (let i = 0; i < count; i++) {
        const flow = sample(x[i]!, y[i]!);
        vx[i] = vx[i]! * 0.84 + flow[0] * 0.16;
        vy[i] = vy[i]! * 0.84 + flow[1] * 0.16;

        let nx = x[i]! + vx[i]! * stepPx * (0.86 + tint[i]! * 0.28);
        let ny = y[i]! + vy[i]! * stepPx * (0.86 + (1 - tint[i]!) * 0.28);

        if (pointer.down) {
          const dx = nx - pointer.x;
          const dy = ny - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 0.5) {
            const fall = (1 - dist / radius) ** 2;
            const swirl = fall * 3.4 * dpr * dt;
            nx += (-dy / dist) * swirl + (dx / dist) * swirl * 0.2;
            ny += (dx / dist) * swirl + (dy / dist) * swirl * 0.2;
          }
        }

        const outside = nx < -cell || ny < -cell || nx > width + cell || ny > height + cell;
        life[i] = life[i]! - dt;
        if (outside || life[i]! <= 0) {
          respawn(i, false);
          continue;
        }

        const ang = Math.atan2(vy[i]!, vx[i]!);
        tint[i] = (tint[i]! + 0.00018 * dt) % 1;
        const colorT = tint[i]! * 0.34 + ((ang + Math.PI) / (Math.PI * 2)) * 0.66;
        const color = Math.min(COLOR_STEPS - 1, (colorT * COLOR_STEPS) | 0);
        const targetBuckets = spark[i] ? sparkBuckets : coreBuckets;
        const targetCounts = spark[i] ? sparkN : coreN;
        pushSegment(targetBuckets, targetCounts, color, x[i]!, y[i]!, nx, ny);
        x[i] = nx;
        y[i] = ny;
      }

      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const ink = 0.075 + 0.11 * (1 - trailNow);
      strokeBuckets(coreBuckets, coreN, ink * 0.42, Math.max(1.5, dpr * 2.3));
      strokeBuckets(coreBuckets, coreN, ink, Math.max(0.75, dpr * 0.78));
      strokeBuckets(sparkBuckets, sparkN, Math.min(0.5, ink * 2.2), Math.max(0.9, dpr * 1.05));
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function frame(now: number) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.max(0.25, Math.min(2.2, (now - last) / 16.67 || 1));
      last = now;
      if (pausedRef.current) return;
      step(dt);
    }

    let sized = "";
    function layout() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(rect.width * dpr));
      const nextH = Math.max(1, Math.round(rect.height * dpr));
      const key = `${nextW}x${nextH}`;
      if (key === sized) return;
      sized = key;
      width = nextW;
      height = nextH;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      cell = Math.max(12, 16 * dpr);
      cols = Math.ceil(width / cell) + 1;
      rows = Math.ceil(height / cell) + 1;
      field = new Float32Array(cols * rows * 2);
      const cssArea = (width / dpr) * (height / dpr);
      count = Math.round(Math.min(4600, Math.max(900, cssArea / 340)));
      x = new Float32Array(count);
      y = new Float32Array(count);
      vx = new Float32Array(count);
      vy = new Float32Array(count);
      tint = new Float32Array(count);
      life = new Float32Array(count);
      spark = new Uint8Array(count);
      coreBuckets = Array.from({ length: COLOR_STEPS }, () => new Float32Array(count * 4));
      sparkBuckets = Array.from({ length: COLOR_STEPS }, () => new Float32Array(count * 4));
      coreN = new Int32Array(COLOR_STEPS);
      sparkN = new Int32Array(COLOR_STEPS);
      updateField();
      for (let i = 0; i < count; i++) respawn(i, true);
      paintBackground(1);
      for (let i = 0; i < 210; i++) step(1);
    }

    function pushSegment(
      buckets: Float32Array[],
      counts: Int32Array,
      color: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
    ) {
      const n = counts[color] ?? 0;
      const buf = buckets[color];
      if (!buf) return;
      const o = n * 4;
      if (o + 3 >= buf.length) return;
      buf[o] = x0;
      buf[o + 1] = y0;
      buf[o + 2] = x1;
      buf[o + 3] = y1;
      counts[color] = n + 1;
    }

    const observer = new ResizeObserver(() => layout());
    observer.observe(canvas);
    layout();
    raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [paletteId, seed]);

  function localPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const node = event.currentTarget;
    const rect = node.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * node.width,
      y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * node.height,
    };
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointerRef.current = { ...localPoint(event), down: true };
      }}
      onPointerMove={(event) => {
        if (!pointerRef.current.down) return;
        pointerRef.current = { ...localPoint(event), down: true };
      }}
      onPointerUp={(event) => {
        pointerRef.current = { ...localPoint(event), down: false };
      }}
      onPointerCancel={() => {
        pointerRef.current.down = false;
      }}
    />
  );
}
