import React from "react";
import { Workflow } from "lucide-react";
import { EtlLabView } from "@/components/labs/EtlLabView";

export default function EtlLabPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)]/15 px-3 py-1 text-xs font-bold text-[var(--color-accent)]">
          <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
          4 Pipeline ETL + Refresh Bulan-2
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Visual Python ETL Lab
        </h1>
      </div>
      <EtlLabView />
    </main>
  );
}
