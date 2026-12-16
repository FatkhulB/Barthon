"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { type BariMood, getBariMouthPath } from "./bari-types";

const GRID_LINES = [
  { x1: 18, y1: 33, x2: 62, y2: 33 },
  { x1: 18, y1: 49, x2: 62, y2: 49 },
  { x1: 32, y1: 20, x2: 32, y2: 62 },
  { x1: 48, y1: 20, x2: 48, y2: 62 },
] as const;

/**
 * Handcrafted animated SVG mascot ("Bari") for Barthon.
 * Zero emojis — 100% vector SVG with Barthon Cobalt-Cyan & Gold tokens and spring motion.
 */
export function BariMascot({
  mood = "idle",
  size = "md",
  onClick,
  className,
}: {
  mood?: BariMood;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const dim = size === "sm" ? 44 : size === "lg" ? 96 : 68;
  const [tapCount, setTapCount] = useState(0);

  const floatAnimate = prefersReduced
    ? undefined
    : mood === "celebrating" || mood === "cheering"
      ? { y: [0, -6, 0], rotate: [0, -3, 3, 0] }
      : mood === "thinking"
        ? { rotate: [0, -2, 0] }
        : { y: [0, -3, 0] };

  const floatTransition = prefersReduced
    ? undefined
    : {
        duration: mood === "celebrating" ? 0.9 : 2.6,
        repeat: Infinity,
        ease: "easeInOut" as const,
      };

  const mouthPath = getBariMouthPath(mood);

  return (
    <motion.button
      type="button"
      onClick={() => {
        setTapCount((c) => c + 1);
        onClick?.();
      }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
      animate={
        prefersReduced
          ? undefined
          : tapCount > 0
            ? { scale: [1, 1.09, 1], ...floatAnimate }
            : floatAnimate
      }
      transition={floatTransition}
      aria-label="Maskot Bari — klik untuk tip Python cepat"
      title="Klik Bari untuk tip Python cepat!"
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
        className
      )}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {mood === "streak_fire" && (
          <motion.path
            d="M40 4 C54 14 66 24 64 42 C63 58 53 72 40 74 C27 72 17 58 16 42 C14 24 26 14 40 4 Z"
            fill="var(--color-accent)"
            fillOpacity="0.24"
            animate={prefersReduced ? undefined : { scale: [1, 1.05, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        )}

        {mood === "celebrating" && (
          <path
            d="M40 5 L43 12 L50 12 L44.5 16.5 L46.5 23 L40 19 L33.5 23 L35.5 16.5 L30 12 L37 12 Z"
            fill="var(--color-accent-soft)"
            stroke="var(--color-accent)"
            strokeWidth="1.5"
          />
        )}

        <motion.path
          d={mood === "waving" || mood === "celebrating" ? "M16 42 Q8 30 12 22" : "M16 45 Q9 48 11 55"}
          stroke="var(--color-primary)"
          strokeWidth="5"
          strokeLinecap="round"
          animate={
            prefersReduced || (mood !== "waving" && mood !== "celebrating")
              ? undefined
              : { rotate: [0, -14, 8, 0] }
          }
          style={{ originX: "16px", originY: "42px" }}
          transition={{ duration: 0.9, repeat: Infinity }}
        />

        <motion.path
          d={mood === "cheering" || mood === "celebrating" ? "M64 42 Q72 30 68 22" : "M64 45 Q71 48 69 55"}
          stroke="var(--color-primary)"
          strokeWidth="5"
          strokeLinecap="round"
          animate={prefersReduced || mood !== "cheering" ? undefined : { rotate: [0, 12, -6, 0] }}
          style={{ originX: "64px", originY: "42px" }}
          transition={{ duration: 0.9, repeat: Infinity }}
        />

        {/* Cobalt-Cyan REPL Body */}
        <rect
          x="16"
          y="18"
          width="48"
          height="46"
          rx="14"
          fill="var(--color-primary)"
          stroke="var(--color-secondary)"
          strokeOpacity="0.45"
          strokeWidth="2"
        />

        {GRID_LINES.map((line, i) => (
          <line
            key={i}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="var(--color-on-primary)"
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />
        ))}

        {/* Warm Python Gold PY Crest */}
        <rect x="33" y="21" width="14" height="8" rx="2.5" fill="var(--color-accent-soft)" />
        <text
          x="40"
          y="27"
          textAnchor="middle"
          fontSize="5.4"
          fontWeight="800"
          fontFamily="monospace"
          fill="var(--color-on-accent-soft)"
        >
          PY
        </text>

        <motion.g
          animate={prefersReduced ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.9, 0.94, 0.98, 1] }}
          style={{ originY: "38px" }}
        >
          <circle cx="31" cy="38" r="4" fill="#FFFFFF" />
          <circle cx="49" cy="38" r="4" fill="#FFFFFF" />
          <circle cx={mood === "thinking" ? 32.5 : 31.5} cy={mood === "thinking" ? 37 : 38} r="2" fill="#0F172A" />
          <circle cx={mood === "thinking" ? 50.5 : 49.5} cy={mood === "thinking" ? 37 : 38} r="2" fill="#0F172A" />
        </motion.g>

        {mood === "thinking" && (
          <>
            <path d="M27 32 L34 33" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M46 31 L53 33" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}

        <path d={mouthPath} stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />

        <rect x="27" y="64" width="8" height="6" rx="3" fill="var(--color-primary)" />
        <rect x="45" y="64" width="8" height="6" rx="3" fill="var(--color-primary)" />

        {mood === "thinking" && (
          <g>
            <circle cx="63" cy="53" r="6.5" fill="var(--color-card)" stroke="var(--color-accent)" strokeWidth="2.2" />
            <line x1="67.5" y1="57.5" x2="73" y2="63" stroke="var(--color-accent)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}

        {mood === "encouraging" && (
          <circle
            cx="65"
            cy="24"
            r="3.5"
            fill="var(--color-accent-soft)"
            stroke="var(--color-on-primary)"
            strokeWidth="1"
          />
        )}
      </svg>
    </motion.button>
  );
}
