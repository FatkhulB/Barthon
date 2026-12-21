import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Cpu,
  Flame,
  FlaskConical,
  GraduationCap,
  Stethoscope,
  Swords,
  Trophy,
  Workflow,
} from "lucide-react";
import { defaultCatalog } from "@/data";

export default function LabsHubPage() {
  const analyticsCount = defaultCatalog.labs("analytics").length;
  const etlCount = defaultCatalog.labs("etl").length;
  const engineCount = defaultCatalog.labs("engine").length;

  const arenaCards = [
    {
      href: "/dojo",
      title: "Shortcut Dojo",
      count: "6 arena",
      desc: "Latihan refleks keyboard dan snippet Pythonic untuk Windows & macOS.",
      icon: Swords,
    },
    {
      href: "/clinic",
      title: "Python Clinic",
      count: "14 kasus",
      desc: "Diagnosa bug nyata, pahami akar masalah, lalu perbaiki di sandbox CPython.",
      icon: Stethoscope,
    },
    {
      href: "/drill",
      title: "Daily Drill",
      count: "60 kartu",
      desc: "Ulangan cepat spaced-repetition FSRS-Lite untuk memperkuat ingatan sintaks.",
      icon: Flame,
    },
    {
      href: "/capstone",
      title: "Capstones",
      count: "Proyek akhir",
      desc: "Tantangan end-to-end dengan berkas .py dan .ipynb siap portofolio.",
      icon: Trophy,
    },
    {
      href: "/exam",
      title: "Mock Exam",
      count: "Simulasi",
      desc: "Ujian waktu nyata untuk menguji kesiapan analitik & rekayasa Python.",
      icon: GraduationCap,
    },
    {
      href: "/playbook",
      title: "Python Playbook",
      count: "91 referensi",
      desc: "Kamus fungsi Python, stdlib, pandas, dan NumPy yang bisa langsung dijalankan.",
      icon: BookOpen,
    },
  ];

  const labCards = [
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
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Pusat Latihan & {analyticsCount + etlCount + engineCount} Labs Interaktif
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-3xl">
          Latihan & Arena Python
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Semua arena kecepatan, debugging, ujian, referensi, dan laboratorium visual dalam satu
          tempat.
        </p>
      </div>

      <section aria-labelledby="arena-heading" className="space-y-4">
        <h2 id="arena-heading" className="text-lg font-bold text-[var(--color-foreground)]">
          Arena Latihan & Referensi
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {arenaCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.04)] transition-colors hover:border-[var(--color-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-muted-foreground)]">
                      {card.count}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                    {card.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
                  Buka Arena
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="labs-heading" className="space-y-4">
        <h2 id="labs-heading" className="text-lg font-bold text-[var(--color-foreground)]">
          {analyticsCount + etlCount + engineCount} Bootcamp Labs
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {labCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-2xl border border-transparent bg-[var(--color-card)] p-6 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.04)] transition-colors hover:border-[var(--color-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 text-xs font-semibold">
                      {card.count}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold group-hover:text-[var(--color-primary)]">
                    {card.title}
                  </h3>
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
      </section>
    </main>
  );
}
