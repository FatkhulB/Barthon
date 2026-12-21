"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Flame,
  Settings,
  Star,
  Trophy,
  Zap,
} from "lucide-react";
import { defaultCatalog } from "@/data";
import {
  formatChapterNumber,
  stripLegacyTierPrefix,
} from "@/lib/learning/chapter-labels";
import { useProgress } from "@/lib/progress";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { BariMascot } from "@/components/mascot/BariMascot";

export default function DashboardPage() {
  const { state, summary } = useProgress();
  const tiers = defaultCatalog.listTiers();
  const missions = defaultCatalog.listMissions();
  const nextMission = missions.find((m) => (summary.stars[m.id] ?? 0) === 0) ?? missions[0];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-transparent bg-[var(--color-card)] p-6 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)]">
        <div className="flex items-center gap-4">
          <BariMascot
            mood={summary.streakCurrent >= 3 ? "streak_fire" : "cheering"}
            size="md"
          />
          <div>
            <p className="text-xs font-bold text-[var(--color-primary)]">
              Level {summary.levelInfo.level} · {summary.levelInfo.title}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
              Halo, {state.preferences.displayName}!
            </h1>
            <p className="tabular-cell mt-0.5 text-xs text-[var(--color-muted-foreground)]">
              {summary.completedMissionsCount} / {missions.length} misi selesai ·{" "}
              {summary.totalStars} / {summary.maxStars} bintang
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/placement"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3.5 text-xs font-semibold text-[var(--color-foreground)] hover:border-[var(--color-primary)] sm:min-h-9"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            Tes Penempatan
          </Link>
          <Link
            href="/settings"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3.5 text-xs font-semibold text-[var(--color-foreground)] hover:border-[var(--color-primary)] sm:min-h-9"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            Pengaturan
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total XP", value: summary.xpTotal, icon: Zap, tone: "text-[var(--color-primary)]" },
          { label: "Streak Harian", value: `${summary.streakCurrent} hari`, icon: Flame, tone: "text-[var(--color-accent)]" },
          { label: "Total Bintang", value: summary.totalStars, icon: Star, tone: "text-[var(--color-accent)]" },
          { label: "Level", value: summary.levelInfo.level, icon: Trophy, tone: "text-[var(--color-success)]" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-transparent bg-[var(--color-card)] p-4 shadow-[0_0_0_1px_var(--color-border)]"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-muted-foreground)]">
                <span>{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.tone}`} aria-hidden="true" />
              </div>
              <div className="tabular-cell mt-2 text-2xl font-bold text-[var(--color-foreground)]">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      {nextMission && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-primary)]">
          <div>
            <p className="text-xs font-bold text-[var(--color-primary)]">
              Lanjutkan Belajar · Bab {formatChapterNumber(nextMission.tier)}
            </p>
            <h2 className="mt-0.5 text-base font-bold text-[var(--color-foreground)]">
              {defaultCatalog.copy(nextMission.titleId, nextMission.copyParams)}
            </h2>
          </div>
          <Link
            href={`/learn/${nextMission.tier}/${nextMission.slug}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-xs font-bold text-[var(--color-on-primary)] hover:opacity-90"
          >
            Lanjutkan {nextMission.moduleCode}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <SkillRadarChart scores={summary.radar} />
        <ActivityHeatmap activityLog={state.activityLog} />
      </div>

      <details className="group rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-border)]">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-[var(--color-foreground)]">
          <span>Ringkasan Progres Bab 1–6</span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-4 grid gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier) => {
            const chapterMissions = defaultCatalog.listMissions(tier.tier);
            const done = chapterMissions.filter((m) => (summary.stars[m.id] ?? 0) > 0).length;
            const num = formatChapterNumber(tier.tier);
            return (
              <Link
                key={tier.tier}
                href={`/tracks#bab-${num}`}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3.5 transition-colors hover:border-[var(--color-primary)]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--color-primary)]">Bab {num}</span>
                  <span className="tabular-cell font-semibold text-[var(--color-muted-foreground)]">
                    {done}/{chapterMissions.length} misi
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-bold text-[var(--color-foreground)]">
                  {stripLegacyTierPrefix(defaultCatalog.copy(tier.titleId))}
                </p>
              </Link>
            );
          })}
        </div>
      </details>
    </main>
  );
}
