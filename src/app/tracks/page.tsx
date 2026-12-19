import React from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Layers } from "lucide-react";
import { defaultCatalog } from "@/data";

export default function TracksPage() {
  const tiers = defaultCatalog.listTiers();
  const careerLabs = defaultCatalog.careerLabs();

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Kurikulum Lengkap Barthon
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-3xl">
          Jalur Tier 0–5 & Career Labs
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          38 misi inti × 4 cabang terkurasi (152 tugas) ditambah 4 Career Labs berbasis peran industri.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tiers.map((tier) => {
          const missions = defaultCatalog.listMissions(tier.tier);
          const first = missions[0];
          return (
            <div
              key={tier.tier}
              className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="tabular-cell rounded-full bg-[var(--color-primary)]/12 px-2.5 py-0.5 text-xs font-bold text-[var(--color-primary)]">
                    Tier {tier.tier}
                  </span>
                  <span className="tabular-cell text-xs font-semibold text-[var(--color-muted-foreground)]">
                    {missions.length} misi
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[var(--color-foreground)]">
                  {defaultCatalog.copy(tier.titleId)}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                  {defaultCatalog.copy(tier.taglineId)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tier.focusSkills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="rounded border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-muted-foreground)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              {first && (
                <Link
                  href={`/learn/${first.tier}/${first.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
                >
                  Mulai Tier {tier.tier}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-[var(--color-accent)]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--color-foreground)]">
            4 Career Labs (12 Tantangan Peran)
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {careerLabs.map((lab) => (
            <div
              key={lab.slug}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--color-accent)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-accent)]">
                  {lab.targetRole}
                </span>
                <span className="tabular-cell text-xs text-[var(--color-muted-foreground)]">
                  {lab.challenges.length} tantangan
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--color-foreground)]">
                {defaultCatalog.copy(lab.titleId)}
              </h3>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                {defaultCatalog.copy(lab.subtitleId)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={lab.labHref}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-[var(--color-on-primary)] hover:opacity-90"
                >
                  Buka Lab
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
