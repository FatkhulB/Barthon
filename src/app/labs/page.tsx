import React from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Cpu, FlaskConical, Workflow } from "lucide-react";
import { defaultCatalog } from "@/data";

export default function LabsHubPage() {
  const analyticsCount = defaultCatalog.labs("analytics").length;
  const etlCount = defaultCatalog.labs("etl").length;
  const engineCount = defaultCatalog.labs("engine").length;

  const cards = [
    {
      href: "/labs/analytics",
      title: "DataFrame Analytics Lab",
      count: `${analyticsCount} lab`,
      desc: "Field-Zone interaktif dengan dukungan keyboard, kode pandas otomatis, dan grafik/tabel.",
      icon: BarChart3,
    },
    {
      href: "/labs/etl",
      title: "Visual Python ETL Lab",
      count: `${etlCount} lab`,
      desc: "Applied Steps builder, time-travel slider, dan simulasi refresh data Bulan-2.",
      icon: Workflow,
    },
    {
      href: "/labs/engine",
      title: "CPython Engine Lab",
      count: `${engineCount} lab`,
      desc: "Memory Heap id() aliasing, sys.settrace Step-Debugger, Big-O Benchmark & Heatmap Sensitivitas 2D.",
      icon: Cpu,
    },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          {analyticsCount + etlCount + engineCount} Bootcamp Labs Interaktif
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Bootcamp Labs</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Eksperimen visual di atas runtime CPython, pandas, dan NumPy asli di browser.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 transition-colors hover:border-[var(--color-primary)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 text-xs font-semibold">
                    {card.count}
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold group-hover:text-[var(--color-primary)]">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                  {card.desc}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
                Buka Lab
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
