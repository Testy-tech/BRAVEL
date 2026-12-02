"use client";

import { useRef } from "react";

import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  /** "scroll" waits until the block scrolls into view; "mount" plays straight away (app pages). */
  on?: "scroll" | "mount";
  delay?: number;
  as?: "div" | "ul" | "ol" | "section";
};

/** Fades its direct children up. With reduced motion the content is simply shown. */
export function Reveal({ children, className, stagger = 0.07, on = "scroll", delay = 0, as: Tag = "div" }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const el = ref.current;
        if (!el || el.children.length === 0) return;
        gsap.from(el.children, {
          y: on === "mount" ? 24 : 36,
          opacity: 0,
          duration: on === "mount" ? 0.9 : 1,
          stagger,
          delay,
          ease: "expo.out",
          clearProps: "transform,opacity",
          ...(on === "scroll" ? { scrollTrigger: { trigger: el, start: "top 82%" } } : {}),
        });
      });
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  );
}
