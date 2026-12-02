"use client";

import { useRef } from "react";

import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

/** A hairline that draws itself in from its start. */
export function RuleDraw({ vertical = false, className, delay = 0 }: { vertical?: boolean; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.from(ref.current, {
          [vertical ? "scaleY" : "scaleX"]: 0,
          duration: 1.1,
          delay,
          ease: "expo.inOut",
          clearProps: "transform",
        });
      });
    },
    { scope: ref },
  );
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        "block bg-ink/10",
        vertical ? "w-px origin-top" : "h-px w-full origin-left",
        className,
      )}
    />
  );
}
