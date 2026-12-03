"use client";

import { useRef } from "react";

import { gsap, motionOK, SplitText, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

type LineRevealProps = {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
  delay?: number;
  /** Play when scrolled into view instead of on mount. */
  onScroll?: boolean;
};

/** Heading whose lines slide up from behind a mask, as on the landing page. */
export function LineReveal({ children, className, as: Tag = "h1", delay = 0, onScroll = false }: LineRevealProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        if (!ref.current) return;
        const split = SplitText.create(ref.current, { type: "lines", aria: "none", tag: "span", mask: "lines", linesClass: "pb-[0.08em]" });
        gsap.from(split.lines, {
          yPercent: 105,
          duration: 1,
          stagger: 0.08,
          delay,
          ease: "expo.out",
          ...(onScroll ? { scrollTrigger: { trigger: ref.current, start: "top 85%" } } : {}),
        });
        return () => split.revert();
      });
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={cn("text-balance", className)}>
      {children}
    </Tag>
  );
}
