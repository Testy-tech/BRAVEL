"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/marketing/gsap";

const PALETTE = {
  pillar: "#2a35ff",
  beam: "#151515",
  pans: "#ff5b3a",
  finial: "#ffc83d",
  book: "#b9a8f4",
  glint: "#d4f25a",
};

type Part = keyof typeof PALETTE;

/** Each part is drawn offscreen in its own key colour, then read back to colour the blocks. */
const KEY: Record<Exclude<Part, "glint">, [number, number, number]> = {
  pillar: [255, 0, 0],
  beam: [0, 255, 0],
  pans: [0, 0, 255],
  finial: [255, 255, 0],
  book: [255, 0, 255],
};

const SRC_W = 640;
const SRC_H = 420;

function drawScales(ctx: CanvasRenderingContext2D, tiltDeg: number) {
  const rgb = (p: keyof typeof KEY) => `rgb(${KEY[p].join(",")})`;
  ctx.clearRect(0, 0, SRC_W, SRC_H);
  const cx = SRC_W / 2;

  // book / plinth
  ctx.fillStyle = rgb("book");
  ctx.fillRect(cx - 170, 370, 340, 34);
  ctx.fillRect(cx - 150, 350, 300, 22);
  // base + pillar
  ctx.fillStyle = rgb("pillar");
  ctx.beginPath();
  ctx.moveTo(cx - 90, 350);
  ctx.lineTo(cx + 90, 350);
  ctx.lineTo(cx + 40, 318);
  ctx.lineTo(cx - 40, 318);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 12, 70, 24, 250);
  // finial
  ctx.fillStyle = rgb("finial");
  ctx.beginPath();
  ctx.arc(cx, 58, 22, 0, Math.PI * 2);
  ctx.fill();

  // beam, tilted around the pivot
  const pivotY = 98;
  const half = 230;
  const a = (tiltDeg * Math.PI) / 180;
  const lx = cx - Math.cos(a) * half;
  const ly = pivotY - Math.sin(a) * half;
  const rx = cx + Math.cos(a) * half;
  const ry = pivotY + Math.sin(a) * half;
  ctx.strokeStyle = rgb("beam");
  ctx.lineCap = "round";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(rx, ry);
  ctx.stroke();

  // chains and pans
  const drop = 150;
  for (const [x, y] of [
    [lx, ly],
    [rx, ry],
  ] as const) {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 70, y + drop);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 70, y + drop);
    ctx.stroke();
    ctx.fillStyle = rgb("pans");
    ctx.beginPath();
    ctx.ellipse(x, y + drop, 95, 46, 0, 0, Math.PI);
    ctx.fill();
  }
}

function nearestPart(r: number, g: number, b: number): Exclude<Part, "glint"> {
  let best: Exclude<Part, "glint"> = "pillar";
  let bestD = Infinity;
  for (const [part, [kr, kg, kb]] of Object.entries(KEY) as [Exclude<Part, "glint">, [number, number, number]][]) {
    const d = (r - kr) ** 2 + (g - kg) ** 2 + (b - kb) ** 2;
    if (d < bestD) {
      bestD = d;
      best = part;
    }
  }
  return best;
}

/** Cheap stable hash so the "glint" blocks don't flicker between frames. */
function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type Cell = { col: number; row: number; color: string };

export function HalftoneScales() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const srcRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef<{ cells: Cell[]; cols: number; rows: number }>({ cells: [], cols: 0, rows: 0 });
  const pointer = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const reveal = useRef({ p: 0 });
  const [resolution, setResolution] = useState(88);
  const [spacing, setSpacing] = useState(1);
  const [balance, setBalance] = useState(-6);
  const ids = { res: useId(), gap: useId(), bal: useId() };

  // Sample the offscreen drawing into a grid of coloured cells.
  const sample = useCallback(() => {
    if (!srcRef.current) srcRef.current = document.createElement("canvas");
    const src = srcRef.current;
    src.width = SRC_W;
    src.height = SRC_H;
    const ctx = src.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    drawScales(ctx, balance);
    const data = ctx.getImageData(0, 0, SRC_W, SRC_H).data;
    const cols = resolution;
    const cell = SRC_W / cols;
    const rows = Math.floor(SRC_H / cell);
    const filled: (Exclude<Part, "glint"> | null)[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = Math.floor((col + 0.5) * cell);
        const y = Math.floor((row + 0.5) * cell);
        const i = (y * SRC_W + x) * 4;
        filled.push(data[i + 3] > 100 ? nearestPart(data[i], data[i + 1], data[i + 2]) : null);
      }
    }
    const cells: Cell[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const part = filled[row * cols + col];
        if (!part) continue;
        const color = part !== "beam" && hash(col, row) > 0.93 ? PALETTE.glint : PALETTE[part];
        cells.push({ col, row, color });
      }
    }
    cellsRef.current = { cells, cols, rows };
  }, [resolution, balance]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { cells, cols, rows } = cellsRef.current;
    if (!cols) return;
    const size = Math.min(w / cols, h / rows);
    const ox = (w - size * cols) / 2;
    const oy = (h - size * rows) / 2;
    const gap = Math.min(spacing, size * 0.45);
    const p = reveal.current.p;
    const { x: px, y: py, active } = pointer.current;
    const radius = 90;

    for (const c of cells) {
      // Reveal from the bottom up, with a little per-cell jitter.
      const t = (rows - c.row) / rows;
      if (t > p * 1.15 - hash(c.col, c.row) * 0.15) continue;
      let x = ox + c.col * size;
      let y = oy + c.row * size;
      if (active) {
        const dx = x + size / 2 - px;
        const dy = y + size / 2 - py;
        const d = Math.hypot(dx, dy);
        if (d < radius) {
          const push = (1 - d / radius) ** 2 * 26;
          x += (dx / (d || 1)) * push;
          y += (dy / (d || 1)) * push;
        }
      }
      ctx.fillStyle = c.color;
      ctx.fillRect(x + gap / 2, y + gap / 2, size - gap, size - gap);
    }
  }, [spacing]);

  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
    sample();
    draw();
  }, [sample, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(canvas);
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: true };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const onLeave = () => {
      pointer.current.active = false;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [draw]);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        reveal.current.p = 1;
        drawRef.current();
        return;
      }
      gsap.to(reveal.current, {
        p: 1,
        ease: "none",
        onUpdate: () => drawRef.current(),
        scrollTrigger: { trigger: sectionRef.current, start: "top 85%", end: "center 55%", scrub: 0.6 },
      });
      gsap.from("[data-ht-controls] > *", {
        y: 16,
        opacity: 0,
        stagger: 0.06,
        duration: 0.8,
        ease: "expo.out",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%" },
      });
      ScrollTrigger.refresh();
    },
    { scope: sectionRef, dependencies: [] },
  );

  const sliders = [
    { id: ids.res, label: "Grid resolution", min: 32, max: 140, step: 1, value: resolution, set: setResolution, out: resolution },
    { id: ids.gap, label: "Block spacing", min: 0, max: 5, step: 0.5, value: spacing, set: setSpacing, out: spacing },
    { id: ids.bal, label: "Balance", min: -14, max: 14, step: 1, value: balance, set: setBalance, out: `${balance > 0 ? "+" : ""}${balance}°` },
  ];

  return (
    <section ref={sectionRef} aria-labelledby="halftone-title" className="relative border-t border-ink/10 px-4 py-14 lg:px-8">
      <div className="grid items-start gap-8 lg:grid-cols-[18rem_1fr]">
        <div data-ht-controls className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--spacing-nav)+2rem)]">
          <p className="eyebrow">Interactive</p>
          <h2 id="halftone-title" className="-mt-2 text-xl tracking-[-0.02em] text-ink">
            Halftone Balance
          </h2>
          {sliders.map((s) => (
            <div key={s.id} className="grid grid-cols-[7.5rem_1fr_2.75rem] items-center gap-3">
              <label htmlFor={s.id} className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/70">
                {s.label}
              </label>
              <input
                id={s.id}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={(e) => s.set(Number(e.target.value))}
                className="h-1 w-full cursor-pointer appearance-none bg-ink/15 accent-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40 [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-ink"
              />
              <output htmlFor={s.id} className="bg-paper-deep px-1.5 py-0.5 text-center font-mono text-[0.6875rem] text-ink/70">
                {s.out}
              </output>
            </div>
          ))}
          <p className="mt-2 max-w-[16rem] text-xs leading-relaxed text-ink/55">
            Both sides, weighed fairly. Move the sliders, or run your pointer through the blocks.
          </p>
        </div>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Illustration of balance scales drawn in coloured blocks"
          className="aspect-[16/10.5] w-full touch-pan-y"
        />
      </div>
    </section>
  );
}
