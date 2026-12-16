"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, CheckCircle2, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal, SpotlightCard } from "./MotionCore";

export interface JourneyNodeItem {
  tier: number;
  title: string;
  badge: string;
  conceptExpr: string;
  pythonCode: string;
  desc: string;
  href: string;
  earnedStars?: number;
  maxStars?: number;
}

/**
 * Scroll-driven Tier 0 -> Tier 5 timeline whose glowing Cobalt-Cyan to Gold rail draws smoothly on scroll.
 */
export function ScrollJourneyTimeline({ items }: { items: JourneyNodeItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 78%", "end 68%"],
  });
  const railScaleY = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <div ref={containerRef} className="relative pl-8 sm:pl-12">
      <div
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-[12.5px] w-[3px] rounded-full bg-[var(--color-border)] sm:left-[18.5px]"
      />
      <motion.div
        aria-hidden="true"
        style={
          prefersReduced
            ? { scaleY: 1, transformOrigin: "50% 0%" }
            : { scaleY: railScaleY, transformOrigin: "50% 0%" }
        }
        className="absolute top-2 bottom-2 left-[12.5px] w-[3px] rounded-full bg-gradient-to-b from-[var(--color-primary)] via-[var(--color-secondary)] to-[var(--color-accent)] sm:left-[18.5px]"
      />

      <div className="space-y-5">
        {items.map((item, idx) => {
          const done =
            typeof item.maxStars === "number" &&
            item.maxStars > 0 &&
            (item.earnedStars ?? 0) >= item.maxStars;
          return (
            <Reveal key={item.tier} delay={Math.min(idx * 0.05, 0.25)} y={16}>
              <div className="relative">
                <div
                  aria-hidden="true"
                  className={cn(
                    "tabular-cell absolute top-5 -left-8 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold shadow-sm sm:-left-10",
                    done
                      ? "border-[var(--color-success)] bg-[var(--color-success)] text-[var(--color-on-success)]"
                      : "border-[var(--color-primary)] bg-[var(--color-card)] text-[var(--color-primary)]"
                  )}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : item.tier}
                </div>

                <SpotlightCard className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-cell rounded-full bg-[var(--color-primary)]/12 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-primary)]">
                          {item.badge}
                        </span>
                        {typeof item.maxStars === "number" && item.maxStars > 0 && (
                          <span className="tabular-cell inline-flex items-center gap-1 rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-foreground)]">
                            <Star className="h-3 w-3 fill-[var(--color-accent)] text-[var(--color-accent)]" />
                            {item.earnedStars ?? 0}/{item.maxStars}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[var(--color-foreground)] sm:text-lg">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)] sm:text-sm">
                        {item.desc}
                      </p>
                    </div>

                    <Link
                      href={item.href}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-on-primary)] transition-opacity hover:opacity-95"
                    >
                      <span>Latih Tier {item.tier}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="mt-3 grid gap-2 border-t border-[var(--color-border)] pt-3 sm:grid-cols-2">
                    <div className="min-w-0 rounded-lg bg-[var(--color-muted)]/60 px-3 py-2">
                      <span className="block text-[10px] font-bold tracking-wider text-[var(--color-muted-foreground)] uppercase">
                        Konsep Inti
                      </span>
                      <code className="tabular-cell mt-0.5 block overflow-x-auto text-xs font-semibold break-words text-[var(--color-foreground)]">
                        {item.conceptExpr}
                      </code>
                    </div>
                    <div className="min-w-0 rounded-lg bg-[var(--color-primary)]/8 px-3 py-2">
                      <span className="block text-[10px] font-bold tracking-wider text-[var(--color-primary)] uppercase">
                        Kode Python
                      </span>
                      <code className="tabular-cell mt-0.5 block overflow-x-auto text-xs font-semibold break-all text-[var(--color-foreground)]">
                        {item.pythonCode}
                      </code>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
