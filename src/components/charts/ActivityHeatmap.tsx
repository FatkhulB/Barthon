"use client";

import React, { useMemo } from "react";
import type { DailyActivity } from "@/lib/entities";
import { toLocalDateKey } from "@/lib/progress";
import { cn } from "@/lib/utils";

interface ActivityHeatmapProps {
  activityLog: Record<string, DailyActivity>;
}

export function ActivityHeatmap({ activityLog }: ActivityHeatmapProps) {
  const days = useMemo(() => {
    const out: Array<{ key: string; xp: number }> = [];
    const today = new Date();
    for (let i = 83; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = toLocalDateKey(d);
      out.push({ key, xp: activityLog[key]?.xpEarned ?? 0 });
    }
    return out;
  }, [activityLog]);

  const activeDays = days.filter((d) => d.xp > 0).length;

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--color-foreground)]">
          Aktivitas 12 Minggu Terakhir
        </h2>
        <span className="tabular-cell text-xs font-semibold text-[var(--color-muted-foreground)]">
          {activeDays} hari aktif
        </span>
      </div>

      <div
        className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1"
        role="img"
        aria-label={`Peta panas aktivitas 84 hari terakhir, ${activeDays} hari aktif`}
      >
        {days.map((day) => {
          const level =
            day.xp === 0 ? 0 : day.xp < 30 ? 1 : day.xp < 80 ? 2 : 3;
          return (
            <div
              key={day.key}
              title={`${day.key}: ${day.xp} XP`}
              className={cn(
                "h-4 w-4 rounded-sm border border-[var(--color-border)]/50",
                level === 0 && "bg-[var(--color-muted)]",
                level === 1 && "bg-[var(--color-primary)]/30",
                level === 2 && "bg-[var(--color-primary)]/65",
                level === 3 && "bg-[var(--color-accent)]",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
