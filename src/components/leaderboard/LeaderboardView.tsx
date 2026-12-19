"use client";

import React, { useEffect, useState } from "react";
import { Flame, ShieldCheck, Star, Trophy } from "lucide-react";
import { LEVEL_LADDER_MILESTONES, type LeaderboardSortKey, type RankedLeaderboardEntry } from "@/lib/leaderboard/ranking";
import { cn } from "@/lib/utils";

export function LeaderboardView() {
  const [sortBy, setSortBy] = useState<LeaderboardSortKey>("xp");
  const [entries, setEntries] = useState<RankedLeaderboardEntry[]>([]);
  const [mode, setMode] = useState<string>("loading");

  useEffect(() => {
    let active = true;
    fetch(`/api/leaderboard?sort=${sortBy}`)
      .then((res) => res.json())
      .then((data: { mode?: string; entries?: RankedLeaderboardEntry[] }) => {
        if (!active) return;
        setMode(data.mode ?? "ok");
        setEntries(data.entries ?? []);
      })
      .catch(() => {
        if (active) setMode("local_only");
      });
    return () => {
      active = false;
    };
  }, [sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(["xp", "streak", "stars"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setSortBy(k)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase",
                sortBy === k
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]",
              )}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted-foreground)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
          Hanya akun opt-in yang tampil
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center text-xs text-[var(--color-muted-foreground)]">
          {mode === "local_only"
            ? "Leaderboard cloud belum dikonfigurasi. Aktifkan Supabase di .env.local untuk peringkat global."
            : "Belum ada peserta opt-in pada filter ini."}
        </div>
      ) : (
        <div className="overflow-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[var(--color-header-surface)] text-[11px] text-[var(--color-muted-foreground)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">#</th>
                <th className="px-4 py-2.5 font-semibold">Peserta</th>
                <th className="px-4 py-2.5 font-semibold">Level</th>
                <th className="px-4 py-2.5 text-right font-semibold">XP</th>
                <th className="px-4 py-2.5 text-right font-semibold">Streak</th>
                <th className="px-4 py-2.5 text-right font-semibold">Bintang</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr key={row.userId} className="border-t border-[var(--color-border)]">
                  <td className="tabular-cell px-4 py-2.5 font-bold text-[var(--color-primary)]">
                    {row.rank}
                  </td>
                  <td className="px-4 py-2.5 font-semibold">{row.displayName}</td>
                  <td className="tabular-cell px-4 py-2.5 text-[var(--color-muted-foreground)]">
                    Lv.{row.level} · {row.levelTitle}
                  </td>
                  <td className="tabular-cell px-4 py-2.5 text-right font-bold">{row.xpTotal}</td>
                  <td className="tabular-cell px-4 py-2.5 text-right">
                    <span className="inline-flex items-center gap-1 text-[var(--color-accent)]">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      {row.streakCurrent}
                    </span>
                  </td>
                  <td className="tabular-cell px-4 py-2.5 text-right">
                    <span className="inline-flex items-center gap-1 text-[var(--color-accent)]">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      {row.totalStars}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Trophy className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
          Tangga Level Barthon
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LEVEL_LADDER_MILESTONES.map((m) => (
            <div
              key={m.minLevel}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs"
            >
              <div className="tabular-cell font-bold text-[var(--color-primary)]">
                Lv.{m.minLevel}+ · {m.title}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--color-muted-foreground)]">
                {m.badgeLabel} ({m.minXp} XP)
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
