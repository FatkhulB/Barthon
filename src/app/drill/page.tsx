import React from "react";
import { Flame } from "lucide-react";
import { DrillDeck } from "@/components/drill/DrillDeck";

export default function DrillPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          FSRS-Lite Spaced Repetition
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Daily Drill</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          60 kartu latihan cepat untuk memperkuat daya ingat jangka panjang konsep Python & pandas.
        </p>
      </div>
      <DrillDeck />
    </main>
  );
}
