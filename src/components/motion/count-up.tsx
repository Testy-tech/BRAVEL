"use client";

import { useRef } from "react";

import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";

const formatter = new Intl.NumberFormat("en-GB");

/** A number that counts up from zero. The final value is in the HTML for screen readers and no-JS. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const el = ref.current;
        if (!el || value === 0) return;
        const state = { n: 0 };
        gsap.to(state, {
          n: value,
          duration: 1.2,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = formatter.format(Math.round(state.n));
          },
        });
      });
    },
    { scope: ref, dependencies: [value] },
  );
  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {formatter.format(value)}
    </span>
  );
}
