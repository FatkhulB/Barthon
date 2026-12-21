"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { defaultCatalog } from "@/data";
import { formatChapterBadge } from "@/lib/learning/chapter-labels";
import { cn } from "@/lib/utils";

export default function PlaybookPage() {
  const entries = useMemo(() => defaultCatalog.playbook(), []);
  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(entries.map((e) => e.category)))],
    [entries],
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (category !== "Semua" && e.category !== category) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.syntax.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [entries, query, category]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {entries.length} Referensi Runnable
        </span>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Python Playbook</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Setiap entri dilengkapi penjelasan jebakan, logika, dan sandbox CPython live.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <div className="flex items-center gap-2 rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-3 py-2">
          <Search className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari fungsi, metode pandas, atau sintaks..."
            className="w-full bg-transparent text-xs outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                category === cat
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-muted-foreground)]",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((entry) => (
          <Link
            key={entry.slug}
            href={`/playbook/${entry.slug}`}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 transition-colors hover:border-[var(--color-primary)]"
          >
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-[var(--color-primary)]">{entry.category}</span>
              <span className="tabular-cell text-[var(--color-muted-foreground)]">
                {formatChapterBadge(entry.tier)}
              </span>
            </div>
            <h2 className="tabular-cell mt-1.5 text-sm font-bold text-[var(--color-foreground)]">
              {entry.name}
            </h2>
            <p className="tabular-cell mt-1 truncate text-[11px] text-[var(--color-muted-foreground)]">
              {entry.syntax}
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
