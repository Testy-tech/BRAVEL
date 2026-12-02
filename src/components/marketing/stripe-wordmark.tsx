"use client";

import { useEffect, useRef } from "react";

import { siteConfig } from "@/config/site";

const STRIPE = 7; // px per stripe row
const BG = "#d4f25a";
const FRONT = "#0f5a3d";
const BACK = "#a8cf3a";

/**
 * The brand name drawn as horizontal stripes that ripple like a broadcast signal.
 * Stripes lean away from the pointer. Falls back to a still frame for reduced motion.
 */
export function StripeWordmark() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const src = document.createElement("canvas");
    const sctx = src.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;

    type Run = { y: number; x0: number; x1: number };
    let runs: Run[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let pointerX = -9999;
    let pointerY = -9999;
    let raf = 0;
    let visible = false;
    const start = performance.now();

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      src.width = Math.round(w);
      src.height = Math.round(h);
      const name = siteConfig.name.toLowerCase();
      let size = h * 0.78;
      sctx.font = `500 ${size}px ${getComputedStyle(document.body).fontFamily}`;
      const measured = sctx.measureText(name).width;
      if (measured > w * 0.86) size *= (w * 0.86) / measured;
      sctx.clearRect(0, 0, src.width, src.height);
      sctx.font = `500 ${size}px ${getComputedStyle(document.body).fontFamily}`;
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillStyle = "#000";
      sctx.fillText(name, src.width / 2, src.height * 0.54);

      const data = sctx.getImageData(0, 0, src.width, src.height).data;
      runs = [];
      for (let y = Math.floor(STRIPE / 2); y < src.height; y += STRIPE) {
        let inRun = false;
        let x0 = 0;
        for (let x = 0; x < src.width; x++) {
          const filled = data[(y * src.width + x) * 4 + 3] > 120;
          if (filled && !inRun) {
            inRun = true;
            x0 = x;
          } else if (!filled && inRun) {
            inRun = false;
            runs.push({ y, x0, x1: x });
          }
        }
        if (inRun) runs.push({ y, x0, x1: src.width });
      }
    };

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);
      const bar = STRIPE * 0.62;
      for (const pass of [BACK, FRONT]) {
        ctx.fillStyle = pass;
        const depth = pass === BACK ? 1 : 0;
        for (const r of runs) {
          const wave = reduce ? 0 : Math.sin(r.y * 0.045 + t * 2.2) * 6 + Math.sin(r.y * 0.11 - t * 3.1) * 2.5;
          const dy = r.y - pointerY;
          const pull = Math.exp(-(dy * dy) / 1800) * (pointerX > -999 ? 1 : 0);
          const dir = (r.x0 + r.x1) / 2 < pointerX ? -1 : 1;
          const off = wave + dir * pull * 34 + depth * 10;
          ctx.fillRect(r.x0 + off, r.y - bar / 2 + depth * 5, r.x1 - r.x0, bar);
        }
      }
    };

    const loop = (now: number) => {
      draw(now);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
    };
    const onLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    });
    const ro = new ResizeObserver(() => {
      layout();
      draw(performance.now());
    });

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      layout();
      draw(performance.now());
      io.observe(canvas);
      ro.observe(wrap);
    });
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative h-[clamp(14rem,32vw,30rem)] w-full bg-lime">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" role="img" aria-label={`${siteConfig.name} wordmark`} />
    </div>
  );
}
