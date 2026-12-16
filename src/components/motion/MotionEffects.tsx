"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn, formatNumberId } from "@/lib/utils";

/**
 * Smooth numeric counter triggered when scrolled into view.
 */
export function AnimatedCounter({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView || prefersReduced) return;
    const startVal = 0;
    const duration = 550;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, prefersReduced, value]);

  const shownValue = !inView || prefersReduced ? value : display;

  return (
    <span ref={ref} className={cn("tabular-cell", className)}>
      {formatNumberId(shownValue)}
      {suffix}
    </span>
  );
}

const BURST_PARTICLES = [
  { angle: 0, dist: 54, color: "var(--color-primary)" },
  { angle: 45, dist: 46, color: "var(--color-accent)" },
  { angle: 90, dist: 58, color: "var(--color-ref-1)" },
  { angle: 135, dist: 44, color: "var(--color-success)" },
  { angle: 180, dist: 54, color: "var(--color-accent-soft)" },
  { angle: 225, dist: 48, color: "var(--color-primary)" },
  { angle: 270, dist: 56, color: "var(--color-ref-3)" },
  { angle: 315, dist: 46, color: "var(--color-accent)" },
];

/**
 * Lightweight geometric celebration burst on 3-Star mastery (disabled under reduced-motion).
 */
export function CelebrationBurst({ active }: { active: boolean }) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      {BURST_PARTICLES.map((p, idx) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * p.dist;
        const ty = Math.sin(rad) * p.dist;
        return (
          <motion.span
            key={idx}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
            animate={{ opacity: 0, x: tx, y: ty, scale: 1.15, rotate: 140 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            style={{ backgroundColor: p.color }}
            className="absolute h-2.5 w-2.5 rounded-sm"
          />
        );
      })}
    </div>
  );
}
