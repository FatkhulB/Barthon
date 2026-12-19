"use client";

import React, { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    id: "loop",
    label: "1. Loop Imperatif",
    complexity: "Verbose · O(n)",
    summary: "Langkah awal yang jelas bagi pemula: membangun list hasil secara eksplisit.",
    code: `hasil = []
for row in transaksi:
    if row["qty"] > 0 and row["status"] == "lunas":
        hasil.append(row["qty"] * row["harga"])
total = sum(hasil)`,
  },
  {
    id: "comp",
    label: "2. List Comprehension",
    complexity: "Pythonic · Ringkas",
    summary: "Satu ekspresi deklaratif yang lebih cepat dibaca dan idiomatis di Python modern.",
    code: `total = sum(
    row["qty"] * row["harga"]
    for row in transaksi
    if row["qty"] > 0 and row["status"] == "lunas"
)`,
  },
  {
    id: "pandas",
    label: "3. Vektorisasi pandas",
    complexity: "Skala Data · SIMD/C",
    summary: "Operasi kolom vektor tanpa iterasi Python untuk jutaan baris analitik bisnis.",
    code: `aktif = df[(df["qty"] > 0) & (df["status"] == "lunas")]
total = (aktif["qty"] * aktif["harga"]).sum()`,
  },
];

export function PythonMorphExplorer() {
  const [activeId, setActiveId] = useState(STAGES[0].id);
  const stage = STAGES.find((s) => s.id === activeId) ?? STAGES[0];

  return (
    <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-accent)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Python Morph Explorer
          </span>
          <h2 className="mt-1 text-xl font-bold text-[var(--color-foreground)]">
            Satu Masalah, Tiga Evolusi Gaya Python
          </h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                activeId === s.id
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <pre className="tabular-cell m-0 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-4 text-xs leading-6 text-[var(--color-foreground)]">
          {stage.code}
        </pre>
        <div className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]/40 p-4 text-xs">
          <div className="space-y-2">
            <div className="inline-flex rounded-full bg-[var(--color-primary)]/12 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-primary)]">
              {stage.complexity}
            </div>
            <p className="leading-relaxed text-[var(--color-muted-foreground)]">{stage.summary}</p>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)]">
            <span>Dipelajari di Tier 1 → Tier 3</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
