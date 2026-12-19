import React from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { defaultCatalog } from "@/data";

export default function CapstonePage() {
  const capstones = defaultCatalog.capstones();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)]/15 px-3 py-1 text-xs font-bold text-[var(--color-accent)]">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          Ekspor/Impor .py & .ipynb (nbformat v4)
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Proyek Capstone
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          4 proyek end-to-end dengan pengujian CPython multi-tugas dan round-trip Jupyter Notebook.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {capstones.map((cap) => (
          <Link
            key={cap.slug}
            href={`/capstone/${cap.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 transition-colors hover:border-[var(--color-primary)]"
          >
            <div>
              <span className="tabular-cell text-xs font-bold text-[var(--color-accent)]">
                {cap.tasks.length} Tugas Terpadu
              </span>
              <h2 className="mt-1 text-lg font-bold group-hover:text-[var(--color-primary)]">
                {defaultCatalog.copy(cap.titleId)}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                {defaultCatalog.copy(cap.subtitleId)}
              </p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
              Kerjakan Proyek
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
