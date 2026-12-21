"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Crown,
  FlaskConical,
  Play,
  Star,
  Stethoscope,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import {
  formatChapterBanner,
  formatChapterNumber,
  stripLegacyTierPrefix,
} from "@/lib/learning/chapter-labels";
import {
  buildWindingBezierPath,
  getNodePosition,
  getRoadmapCanvasHeight,
} from "@/lib/learning/roadmap-layout";
import { useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { ChapterProgressRing } from "./ChapterProgressRing";

export interface RoadmapMissionItem {
  id: string;
  tier: number;
  slug: string;
  moduleCode: string;
  title: string;
  subtitle: string;
  isBoss: boolean;
  estimatedMinutes: number;
  branchCount: number;
}

export interface RoadmapChapter {
  tier: number;
  title: string;
  tagline: string;
  focusSkills: string[];
  missions: RoadmapMissionItem[];
}

export interface RoadmapCareerLab {
  slug: string;
  targetRole: string;
  title: string;
  subtitle: string;
  challengeCount: number;
  labHref: string;
}

interface ContinuousRoadmapProps {
  chapters: RoadmapChapter[];
  careerLabs: RoadmapCareerLab[];
}

const ARENA_SHORTCUTS = [
  { href: "/labs", label: "19 Bootcamp Labs", icon: FlaskConical },
  { href: "/dojo", label: "Shortcut Dojo", icon: Swords },
  { href: "/clinic", label: "Python Clinic", icon: Stethoscope },
  { href: "/drill", label: "Daily Drill", icon: Zap },
  { href: "/capstone", label: "Capstones", icon: Trophy },
  { href: "/playbook", label: "Playbook", icon: BookOpen },
] as const;

export function ContinuousRoadmap({ chapters, careerLabs }: ContinuousRoadmapProps) {
  const { summary } = useProgress();
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const flatMissions = useMemo(
    () => chapters.flatMap((c) => c.missions),
    [chapters],
  );

  const activeMission = useMemo(
    () =>
      flatMissions.find((m) => (summary.stars[m.id] ?? 0) === 0) ??
      flatMissions[0] ??
      null,
    [flatMissions, summary.stars],
  );

  const selectedMission = useMemo(
    () => flatMissions.find((m) => m.id === selectedMissionId) ?? null,
    [flatMissions, selectedMissionId],
  );

  const activeChapter = useMemo(() => {
    const tier = activeMission?.tier ?? 0;
    return chapters.find((c) => c.tier === tier) ?? chapters[0] ?? null;
  }, [chapters, activeMission]);

  const totalCompleted = useMemo(
    () => flatMissions.filter((m) => (summary.stars[m.id] ?? 0) > 0).length,
    [flatMissions, summary.stars],
  );

  const scrollToChapter = (tier: number) => {
    setSheetOpen(false);
    const el = document.getElementById(`bab-${formatChapterNumber(tier)}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8">
      {/* Mobile sticky chapter selector chip */}
      {activeChapter && (
        <div className="sticky top-[56px] z-30 -mx-4 mb-4 border-b border-[var(--color-border)] bg-[var(--color-background)]/95 px-4 py-2 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border border-transparent bg-[var(--color-card)] px-3.5 shadow-[0_0_0_1px_var(--color-border),0_4px_12px_rgba(15,23,42,0.06)]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <ChapterProgressRing
                chapterNumber={formatChapterNumber(activeChapter.tier)}
                completed={
                  activeChapter.missions.filter((m) => (summary.stars[m.id] ?? 0) > 0).length
                }
                total={activeChapter.missions.length}
                active
                size={32}
              />
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-bold text-[var(--color-foreground)]">
                  Bab {formatChapterNumber(activeChapter.tier)} ·{" "}
                  {stripLegacyTierPrefix(activeChapter.title)}
                </p>
                <p className="tabular-cell text-[11px] text-[var(--color-muted-foreground)]">
                  {totalCompleted}/{flatMissions.length} misi selesai
                </p>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_272px] lg:items-start">
        {/* Desktop left sticky chapter rail */}
        <aside className="sticky top-20 hidden space-y-2 lg:block">
          <div className="rounded-2xl border border-transparent bg-[var(--color-card)] p-3.5 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)]">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-bold text-[var(--color-foreground)]">Daftar Bab</span>
              <span className="tabular-cell text-[11px] font-bold text-[var(--color-primary)]">
                {totalCompleted}/{flatMissions.length}
              </span>
            </div>
            <nav aria-label="Navigasi bab kurikulum" className="space-y-1">
              {chapters.map((chapter) => {
                const done = chapter.missions.filter((m) => (summary.stars[m.id] ?? 0) > 0).length;
                const isActive = activeChapter?.tier === chapter.tier;
                return (
                  <button
                    key={chapter.tier}
                    type="button"
                    onClick={() => scrollToChapter(chapter.tier)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors",
                      isActive
                        ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                        : "text-[var(--color-foreground)] hover:bg-[var(--color-muted)]",
                    )}
                  >
                    <ChapterProgressRing
                      chapterNumber={formatChapterNumber(chapter.tier)}
                      completed={done}
                      total={chapter.missions.length}
                      active={isActive}
                      size={36}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">
                        {stripLegacyTierPrefix(chapter.title)}
                      </p>
                      <p className="tabular-cell text-[10px] font-semibold text-[var(--color-muted-foreground)]">
                        {done}/{chapter.missions.length} misi
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Center continuous winding path */}
        <section className="min-w-0 space-y-8 pb-20 lg:pb-12">
          <div className="rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)]">
            <h1 className="text-xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-2xl">
              Jalur Belajar Python
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)] sm:text-sm">
              6 bab terstruktur ({flatMissions.length} misi inti × 4 tingkat cabang). Pilih simpul
              untuk mulai langsung di Python Studio.
            </p>
          </div>

          {chapters.map((chapter) => {
            const chapterNum = formatChapterNumber(chapter.tier);
            const doneCount = chapter.missions.filter(
              (m) => (summary.stars[m.id] ?? 0) > 0,
            ).length;
            const points = chapter.missions.map((_, idx) => getNodePosition(idx));
            const canvasHeight = getRoadmapCanvasHeight(chapter.missions.length);
            const bezierPath = buildWindingBezierPath(points);

            return (
              <div
                key={chapter.tier}
                id={`bab-${chapterNum}`}
                className="scroll-mt-28 space-y-4 lg:scroll-mt-20"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--color-primary)] px-5 py-4 text-[var(--color-on-primary)] shadow-md">
                  <div className="min-w-0">
                    <span className="tabular-cell inline-block rounded-full bg-white/18 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                      {formatChapterBanner(chapter.tier)}
                    </span>
                    <h2 className="mt-1 text-base font-bold sm:text-lg">
                      {stripLegacyTierPrefix(chapter.title)}
                    </h2>
                    <p className="mt-0.5 text-xs opacity-90">{chapter.tagline}</p>
                  </div>
                  <div className="tabular-cell shrink-0 rounded-xl bg-white/16 px-3 py-1.5 text-xs font-bold">
                    {doneCount}/{chapter.missions.length} selesai
                  </div>
                </div>

                {/* Winding SVG Bezier path canvas (pure left/top, zero CSS transform) */}
                <div
                  className="relative mx-auto w-full max-w-[520px] rounded-2xl border border-transparent bg-[var(--color-card)] shadow-[0_0_0_1px_var(--color-border),0_4px_14px_rgba(15,23,42,0.04)]"
                  style={{ height: `${canvasHeight}px` }}
                >
                  <svg
                    viewBox={`0 0 100 ${canvasHeight}`}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <path
                      d={bezierPath}
                      fill="none"
                      stroke="var(--color-border)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeDasharray="3 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>

                  {chapter.missions.map((mission, idx) => {
                    const pt = points[idx];
                    const stars = summary.stars[mission.id] ?? 0;
                    const completed = stars > 0;
                    const isCurrent = activeMission?.id === mission.id;
                    const isSelected = selectedMissionId === mission.id;

                    return (
                      <div
                        key={mission.id}
                        className="absolute"
                        style={{
                          left: `${pt.xPct}%`,
                          top: `${pt.yPx}px`,
                          marginLeft: "-32px",
                          marginTop: "-32px",
                          width: "64px",
                        }}
                      >
                        {isCurrent && (
                          <div className="pointer-events-none absolute -top-8 left-1/2 -ml-[62px] w-[124px] text-center">
                            <span className="inline-block rounded-full bg-[var(--color-accent)] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[var(--color-on-accent)] shadow-sm">
                              KAMU DI SINI · MULAI
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedMissionId((prev) =>
                              prev === mission.id ? null : mission.id,
                            )
                          }
                          aria-label={`${mission.moduleCode}: ${mission.title}${
                            completed ? `, ${stars} bintang` : ""
                          }`}
                          aria-expanded={isSelected}
                          className={cn(
                            "flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 font-bold transition-colors",
                            completed
                              ? "border-[var(--color-success)] bg-[var(--color-success)] text-[var(--color-on-success)] shadow-md"
                              : isCurrent
                                ? "border-[var(--color-accent)] bg-[var(--color-primary)] text-[var(--color-on-primary)] ring-4 ring-[var(--color-primary)]/20 shadow-lg"
                                : mission.isBoss
                                  ? "border-[var(--color-accent)] bg-[var(--color-card)] text-[var(--color-accent)] shadow-sm hover:bg-[var(--color-muted)]"
                                  : "border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-foreground)] shadow-sm hover:border-[var(--color-primary)]",
                          )}
                        >
                          {completed ? (
                            <Check className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
                          ) : mission.isBoss ? (
                            <Crown className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
                          ) : isCurrent ? (
                            <Play className="ml-0.5 h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
                          ) : (
                            <span className="tabular-cell text-xs font-bold">
                              {mission.moduleCode}
                            </span>
                          )}
                        </button>

                        <div className="pointer-events-none mt-1.5 -ml-14 w-[176px] text-center">
                          <span className="inline-block max-w-full truncate rounded-md bg-[var(--color-card)]/95 px-1.5 py-0.5 text-[11px] font-semibold text-[var(--color-foreground)]">
                            {mission.title}
                          </span>
                          {completed && (
                            <span className="mt-0.5 flex items-center justify-center gap-0.5">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={cn(
                                    "h-3 w-3",
                                    n <= stars
                                      ? "fill-[var(--color-accent)] text-[var(--color-accent)]"
                                      : "text-[var(--color-border)]",
                                  )}
                                  aria-hidden="true"
                                />
                              ))}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {/* Desktop right sidebar: Career Labs & Arenas */}
        <aside className="sticky top-20 hidden space-y-4 lg:block">
          <div className="rounded-2xl border border-transparent bg-[var(--color-card)] p-4 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)]">
            <div className="mb-3 flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <h2 className="text-xs font-bold text-[var(--color-foreground)]">Career Labs</h2>
            </div>
            <div className="space-y-2.5">
              {careerLabs.map((lab) => (
                <Link
                  key={lab.slug}
                  href={lab.labHref}
                  className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 transition-colors hover:border-[var(--color-primary)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-[var(--color-accent)]">
                      {lab.targetRole}
                    </span>
                    <span className="tabular-cell text-[10px] text-[var(--color-muted-foreground)]">
                      {lab.challengeCount} tugas
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[var(--color-foreground)]">
                    {lab.title}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-transparent bg-[var(--color-card)] p-4 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)]">
            <h2 className="mb-2.5 text-xs font-bold text-[var(--color-foreground)]">
              Arena Latihan Cepat
            </h2>
            <div className="space-y-1">
              {ARENA_SHORTCUTS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex min-h-[38px] items-center justify-between rounded-xl px-2.5 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                      {item.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Selected mission preview card */}
      {selectedMission && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`Detail misi ${selectedMission.title}`}
          className="fixed inset-x-4 bottom-[128px] z-40 mx-auto max-w-md rounded-2xl border border-transparent bg-[var(--color-card)] p-4 shadow-[0_0_0_1px_var(--color-border),0_18px_40px_rgba(15,23,42,0.22)] lg:inset-x-auto lg:right-6 lg:bottom-20"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="tabular-cell text-[10px] font-bold text-[var(--color-primary)] uppercase">
                Bab {formatChapterNumber(selectedMission.tier)} · {selectedMission.moduleCode}
                {selectedMission.isBoss ? " · Boss" : ""}
              </span>
              <h3 className="mt-0.5 text-sm font-bold text-[var(--color-foreground)]">
                {selectedMission.title}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">
                {selectedMission.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMissionId(null)}
              aria-label="Tutup detail misi"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="tabular-cell text-[11px] font-semibold text-[var(--color-muted-foreground)]">
              ~{selectedMission.estimatedMinutes} mnt · {selectedMission.branchCount} cabang
            </span>
            <Link
              href={`/learn/${selectedMission.tier}/${selectedMission.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-xs font-bold text-[var(--color-on-primary)] hover:opacity-90"
            >
              Mulai Misi
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Sticky Continue pill */}
      {activeMission && (
        <div className="fixed right-4 bottom-[72px] z-30 lg:right-6 lg:bottom-6">
          <Link
            href={`/learn/${activeMission.tier}/${activeMission.slug}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-xs font-bold text-[var(--color-on-primary)] shadow-lg hover:opacity-95"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Lanjutkan {activeMission.moduleCode}
          </Link>
        </div>
      )}

      {/* Mobile chapter bottom sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/45 lg:hidden">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pilih bab kurikulum"
            className="max-h-[80dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-[var(--color-card)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--color-foreground)]">Pilih Bab Materi</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup daftar bab"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2">
              {chapters.map((chapter) => {
                const done = chapter.missions.filter((m) => (summary.stars[m.id] ?? 0) > 0).length;
                return (
                  <button
                    key={chapter.tier}
                    type="button"
                    onClick={() => scrollToChapter(chapter.tier)}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3.5 py-2 text-left"
                  >
                    <ChapterProgressRing
                      chapterNumber={formatChapterNumber(chapter.tier)}
                      completed={done}
                      total={chapter.missions.length}
                      active={activeChapter?.tier === chapter.tier}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[var(--color-foreground)]">
                        Bab {formatChapterNumber(chapter.tier)} ·{" "}
                        {stripLegacyTierPrefix(chapter.title)}
                      </p>
                      <p className="tabular-cell text-[11px] text-[var(--color-muted-foreground)]">
                        {done}/{chapter.missions.length} misi selesai
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
