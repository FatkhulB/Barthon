import React from "react";
import { BarChart3 } from "lucide-react";
import { AnalyticsLabView } from "@/components/labs/AnalyticsLabView";

export default function AnalyticsLabPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          6 Lab Analitik pandas
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          DataFrame Analytics Lab
        </h1>
      </div>
      <AnalyticsLabView />
    </main>
  );
}
