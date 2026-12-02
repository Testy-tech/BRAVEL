"use client";

import { useRef } from "react";

import { gsap, motionOK, useGSAP } from "@/lib/marketing/gsap";

type RevealProps = { children: React.ReactNode; className?: string; stagger?: number };

/** Fades its direct children up as they scroll into view. */
export function Reveal({ children, className, stagger = 0.08 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const el = ref.current;
        if (!el) return;
        gsap.from(el.children, {
          y: 36,
          opacity: 0,
          duration: 1,
          stagger,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 82%" },
        });
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
