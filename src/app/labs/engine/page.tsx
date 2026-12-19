import React from "react";
import { Cpu } from "lucide-react";
import { EngineLabView } from "@/components/labs/EngineLabView";

export default function EngineLabPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          9 Lab Internals & Sensitivitas 2D
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          CPython Engine Lab
        </h1>
      </div>
      <EngineLabView />
    </main>
  );
}
