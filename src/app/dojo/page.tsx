import React from "react";
import { Swords } from "lucide-react";
import { DojoWorkspace } from "@/components/dojo/DojoWorkspace";

export default function DojoPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)]/15 px-3 py-1 text-xs font-bold text-[var(--color-accent)]">
          <Swords className="h-3.5 w-3.5" aria-hidden="true" />
          6 Arena Kecepatan · Win & macOS
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Shortcut Dojo</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Latih refleks pintasan keyboard dan pengetikan snippet Pythonic dengan sistem combo.
        </p>
      </div>
      <DojoWorkspace />
    </main>
  );
}
