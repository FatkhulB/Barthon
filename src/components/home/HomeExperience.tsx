"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code2,
  Compass,
  FlaskConical,
  Map,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Swords,
  Trophy,
} from "lucide-react";
import { BariMascot } from "@/components/mascot/BariMascot";
import {
  AnimatedCounter,
  ScrollJourneyTimeline,
  SpotlightCard,
  type JourneyNodeItem,
} from "@/components/motion/MotionPrimitives";
import { HeroMiniPython } from "./HeroMiniPython";
import { PythonMorphExplorer } from "./PythonMorphExplorer";

const JOURNEY_NODES: JourneyNodeItem[] = [
  { tier: 0, badge: "Bab 1", title: "Fondasi CPython", conceptExpr: "total = qty * harga", pythonCode: "omzet = [q * h for q, h in item]", desc: "Variabel, aritmetika, boolean, dan kontrol alur tanpa jebakan.", href: "/learn/0/t0-01-variabel-aritmetika" },
  { tier: 1, badge: "Bab 2", title: "Struktur Data", conceptExpr: "list / dict / set", pythonCode: "harga_map = {p['id']: p['harga'] for p in produk}", desc: "list, tuple, dict, set, mutability, dan pemahaman fungsi.", href: "/tracks#bab-2" },
  { tier: 2, badge: "Bab 3", title: "Idiom & Pembersihan", conceptExpr: "regex + datetime", pythonCode: "bersih = teks.strip().lower()", desc: "Comprehension, regex, datetime, serta penanganan CSV/JSON.", href: "/tracks#bab-3" },
  { tier: 3, badge: "Bab 4", title: "pandas Analytics", conceptExpr: "groupby + merge", pythonCode: "df.groupby('cabang')['omzet'].sum()", desc: "GroupBy, Merge anti fan-out, pivot table, dan reporting.", href: "/tracks#bab-4" },
  { tier: 4, badge: "Bab 5", title: "ETL & Arsitektur", conceptExpr: "yield + dataclass", pythonCode: "@dataclass\nclass Transaksi: ...", desc: "Generator, functools, dataclass, dan pipeline ETL.", href: "/labs/etl" },
  { tier: 5, badge: "Bab 6", title: "Engineering Pro", conceptExpr: "O(n) + Decimal", pythonCode: "grid = np.round(rate * modal, 2)", desc: "OOP/Protocol, Decimal finance, NumPy matrix, dan Big-O.", href: "/labs/engine" },
];

const QUICK_DESTINATIONS = [
  {
    href: "/tracks",
    title: "Belajar",
    desc: "Peta 6 bab & 38 misi terpandu dari dasar hingga arsitektur Python.",
    icon: Map,
  },
  {
    href: "/labs",
    title: "Latihan",
    desc: "19 Labs, Shortcut Dojo, Python Clinic, Daily Drill, dan Playbook.",
    icon: FlaskConical,
  },
  {
    href: "/leaderboard",
    title: "Peringkat",
    desc: "Pantau progres, XP, streak harian, dan capaian kompetensi.",
    icon: Trophy,
  },
] as const;

const FEATURE_CARDS = [
  { title: "Execution X-Ray", desc: "Lacak stack frame, perubahan variabel lokal, dan aliasing id() via sys.settrace asli.", icon: Code2, href: "/learn" },
  { title: "Shortcut Dojo", desc: "6 arena kecepatan keyboard dan snippet Pythonic untuk Windows & macOS.", icon: Swords, href: "/dojo" },
  { title: "Broken Python Clinic", desc: "14 kasus debugging nyata: diagnosa akar masalah lalu perbaiki di CPython.", icon: Stethoscope, href: "/clinic" },
  { title: "19 Bootcamp Labs", desc: "Analytics Lab, Visual ETL (Month-2 Refresh), dan Engine Lab interaktif.", icon: FlaskConical, href: "/labs" },
  { title: "91 Runnable Playbook", desc: "Referensi Python, stdlib, pandas, dan NumPy yang bisa langsung dijalankan.", icon: BookOpen, href: "/playbook" },
  { title: "100% Local-First", desc: "Berjalan offline di browser via Pyodide WASM dengan sinkronisasi Supabase opsional.", icon: ShieldCheck, href: "/settings" },
];

export function HomeExperience() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
      {/* Calm hero card */}
      <section className="grid items-center gap-8 rounded-3xl border border-transparent bg-[var(--color-card)] p-6 shadow-[0_0_0_1px_var(--color-border),0_10px_30px_rgba(15,23,42,0.06)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            CPython 3.13 WASM · Grader 5 Dimensi
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
            Kuasai Python dari <span className="text-[var(--color-primary)]">Nol</span> hingga{" "}
            <span className="text-[var(--color-accent)]">Engineering Pro</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--color-muted-foreground)] sm:text-base">
            Bootcamp interaktif pribadi dengan sandbox CPython langsung di browser, peta belajar
            terstruktur, dan 152 cabang misi dataset bisnis Indonesia.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/tracks"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-bold text-[var(--color-on-primary)] shadow-sm transition-opacity hover:opacity-90"
            >
              Mulai Belajar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/placement"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-4 text-sm font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)]"
            >
              <Compass className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              Tes Penempatan
            </Link>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <BariMascot mood="waving" size="sm" />
            <p className="text-xs text-[var(--color-muted-foreground)]">
              <strong className="text-[var(--color-foreground)]">Bari:</strong> Coba ubah kode di
              samping dan klik Jalankan Live tanpa perlu login!
            </p>
          </div>
        </div>

        <HeroMiniPython />
      </section>

      {/* 3 clear primary destination cards */}
      <section aria-label="Menu utama belajar" className="grid gap-4 md:grid-cols-3">
        {QUICK_DESTINATIONS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-border),0_6px_18px_rgba(15,23,42,0.05)] transition-colors hover:border-[var(--color-primary)]"
            >
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-base font-bold text-[var(--color-foreground)] group-hover:text-[var(--color-primary)]">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                  {item.desc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
                Buka
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </section>

      {/* Collapsed overview details keeping home screen calm */}
      <details className="group rounded-2xl border border-transparent bg-[var(--color-card)] p-5 shadow-[0_0_0_1px_var(--color-border)]">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-[var(--color-foreground)]">
          <span>Lihat ringkasan kurikulum, fitur, dan demo transformasi Python</span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-6 space-y-10 border-t border-[var(--color-border)] pt-6">
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-5 sm:grid-cols-4">
            {[
              { value: 152, label: "Cabang Misi Terverifikasi" },
              { value: 91, label: "Playbook Runnable" },
              { value: 19, label: "Bootcamp Labs" },
              { value: 60, label: "Kartu Daily Drill" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="tabular-cell text-2xl font-bold text-[var(--color-primary)] sm:text-3xl">
                  <AnimatedCounter value={stat.value} suffix="+" />
                </div>
                <div className="mt-1 text-xs font-medium text-[var(--color-muted-foreground)]">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <PythonMorphExplorer />

          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-xl font-bold text-[var(--color-foreground)]">
                Peta Perjalanan Bab 1 sampai Bab 6
              </h2>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)] sm:text-sm">
                Kurikulum terstruktur dari sintaks dasar hingga optimasi dan arsitektur Python.
              </p>
            </div>
            <ScrollJourneyTimeline items={JOURNEY_NODES} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.title} href={card.href}>
                  <SpotlightCard className="h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-5 transition-colors hover:border-[var(--color-primary)]">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-sm font-bold text-[var(--color-foreground)]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                      {card.desc}
                    </p>
                  </SpotlightCard>
                </Link>
              );
            })}
          </div>
        </div>
      </details>
    </main>
  );
}
