"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Flame, Star, Trophy, Zap } from "lucide-react";
import { defaultCatalog } from "@/data";
import { useProgress } from "@/lib/progress";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { BariMascot } from "@/components/mascot/BariMascot";

export default function DashboardPage() {
  const { state, summary } = useProgress();
  const missions = defaultCatalog.listMissions();
  const nextMission = missions.find((m) => (summary.stars[m.id] ?? 0) === 0) ?? missions[0];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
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
            <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">
              {summary.completedMissionsCount} / {missions.length} misi selesai ·{" "}
              {summary.totalStars} / {summary.maxStars} bintang
            </p>
          </div>
        </div>

        {nextMission && (
          <Link
            href={`/learn/${nextMission.tier}/${nextMission.slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[var(--color-on-primary)] hover:opacity-90"
          >
            Lanjutkan {nextMission.moduleCode}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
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
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4"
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

      <div className="grid gap-6 lg:grid-cols-2">
        <SkillRadarChart scores={summary.radar} />
        <ActivityHeatmap activityLog={state.activityLog} />
      </div>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--color-foreground)]">Akses Cepat Latihan</h2>
          <Link href="/tracks" className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
            Lihat semua jalur
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Shortcut Dojo", desc: "6 arena kecepatan keyboard", href: "/dojo" },
            { title: "Python Clinic", desc: "14 kasus debugging nyata", href: "/clinic" },
            { title: "Daily Drill", desc: "60 kartu FSRS-Lite", href: "/drill" },
            { title: "Bootcamp Labs", desc: "19 lab interaktif", href: "/labs" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3.5 transition-colors hover:border-[var(--color-primary)]"
            >
              <div className="text-sm font-bold text-[var(--color-foreground)]">{item.title}</div>
              <div className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">{item.desc}</div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
