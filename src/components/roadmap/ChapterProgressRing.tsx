import React from "react";

interface ChapterProgressRingProps {
  chapterNumber: number;
  completed: number;
  total: number;
  active?: boolean;
  size?: number;
}

export function ChapterProgressRing({
  chapterNumber,
  completed,
  total,
  active = false,
  size = 40,
}: ChapterProgressRingProps) {
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.max(0, Math.min(1, completed / total)) : 0;
  const dashOffset = circumference * (1 - ratio);
  const allDone = total > 0 && completed >= total;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={allDone ? "var(--color-success)" : "var(--color-primary)"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span
        className={`tabular-cell absolute text-xs font-bold ${
          allDone
            ? "text-[var(--color-success)]"
            : active
              ? "text-[var(--color-primary)]"
              : "text-[var(--color-foreground)]"
        }`}
      >
        {chapterNumber}
      </span>
    </div>
  );
}
