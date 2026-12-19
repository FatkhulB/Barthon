import React from "react";
import Link from "next/link";
import { ArrowRight, Stethoscope } from "lucide-react";
import { defaultCatalog } from "@/data";
import { RichInlineText } from "@/components/ui/RichInlineText";

export default function ClinicPage() {
  const cases = defaultCatalog.clinicCases();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-destructive)]/12 px-3 py-1 text-xs font-bold text-[var(--color-destructive)]">
          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
          {cases.length} Kasus Debugging Nyata
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Broken Python Clinic
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Diagnosa akar masalah (mutable default, aliasing, NaN, fan-out merge) lalu perbaiki langsung di CPython.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((c) => (
          <Link
            key={c.slug}
            href={`/clinic/${c.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 transition-colors hover:border-[var(--color-primary)]"
          >
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--color-destructive)]">{c.category}</span>
                <span className="tabular-cell text-[var(--color-muted-foreground)]">Tier {c.tier}</span>
              </div>
              <h2 className="mt-2 text-sm font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)]">
                {defaultCatalog.copy(c.titleId)}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs text-[var(--color-muted-foreground)]">
                <RichInlineText text={defaultCatalog.copy(c.symptomId)} />
              </p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
              Bedah Kasus
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
