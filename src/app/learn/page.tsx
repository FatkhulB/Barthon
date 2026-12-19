import React from "react";
import Link from "next/link";
import { ArrowRight, Code2, Sparkles } from "lucide-react";
import { defaultCatalog } from "@/data";

export default function LearnIndexPage() {
  const tiers = defaultCatalog.listTiers();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Python Studio · 38 Misi · 152 Cabang
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-3xl">
            Pilih Misi Belajar Barthon
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Mulai dari Tier 0 hingga Tier 5 lengkap dengan Shadow Text, Execution X-Ray, dan grader 5 dimensi.
          </p>
        </div>
        <Link
          href="/learn/0/t0-01-variabel-aritmetika"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-[var(--color-on-primary)] hover:opacity-90"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Mulai Misi 0.1
        </Link>
      </div>

      <div className="space-y-6">
        {tiers.map((tier) => {
          const missions = defaultCatalog.listMissions(tier.tier);
          return (
            <section
              key={tier.tier}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="tabular-cell text-xs font-bold text-[var(--color-primary)]">
                    Tier {tier.tier}
                  </span>
                  <h2 className="text-lg font-bold text-[var(--color-foreground)]">
                    {defaultCatalog.copy(tier.titleId)}
                  </h2>
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    {defaultCatalog.copy(tier.taglineId)}
                  </p>
                </div>
                <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-3 py-1 text-xs font-semibold text-[var(--color-muted-foreground)]">
                  {missions.length} misi
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {missions.map((m) => (
                  <Link
                    key={m.id}
                    href={`/learn/${m.tier}/${m.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3.5 transition-colors hover:border-[var(--color-primary)]"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="tabular-cell font-bold text-[var(--color-primary)]">
                          {m.moduleCode}
                        </span>
                        {m.isBoss && (
                          <span className="rounded bg-[var(--color-accent)]/15 px-1.5 py-0.5 font-bold text-[var(--color-accent)]">
                            Boss
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)]">
                        {defaultCatalog.copy(m.titleId, m.copyParams)}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted-foreground)]">
                        {defaultCatalog.copy(m.subtitleId, m.copyParams)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-[var(--color-muted-foreground)]">
                      <span className="tabular-cell">~{m.estimatedMinutes} mnt</span>
                      <span className="inline-flex items-center gap-1 text-[var(--color-primary)]">
                        Buka
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
