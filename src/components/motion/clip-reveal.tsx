"use client";

import { useRef } from "react";

import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";

type ClipRevealProps = {
  children: React.ReactNode;
  className?: string;
  from?: "left" | "right" | "bottom";
  delay?: number;
};

const start = {
  left: "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
  bottom: "inset(100% 0 0 0)",
} as const;

/** Wipes an illustration panel open, as on the auth screens. */
export function ClipReveal({ children, className, from = "left", delay = 0.1 }: ClipRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.fromTo(
          ref.current,
          { clipPath: start[from] },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, delay, ease: "expo.inOut", clearProps: "clipPath" },
        );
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
