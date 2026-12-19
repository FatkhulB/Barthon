"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Swords,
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
  { tier: 0, badge: "Tier 0", title: "Fondasi CPython", conceptExpr: "total = qty * harga", pythonCode: "omzet = [q * h for q, h in item]", desc: "Variabel, aritmetika, boolean, dan kontrol alur tanpa jebakan.", href: "/learn/0/t0-01-variabel-aritmetika" },
  { tier: 1, badge: "Tier 1", title: "Struktur Data", conceptExpr: "list / dict / set", pythonCode: "harga_map = {p['id']: p['harga'] for p in produk}", desc: "list, tuple, dict, set, mutability, dan pemahaman fungsi.", href: "/tracks" },
  { tier: 2, badge: "Tier 2", title: "Idiom & Pembersihan", conceptExpr: "regex + datetime", pythonCode: "bersih = teks.strip().lower()", desc: "Comprehension, regex, datetime, serta penanganan CSV/JSON.", href: "/tracks" },
  { tier: 3, badge: "Tier 3", title: "pandas Analytics", conceptExpr: "groupby + merge", pythonCode: "df.groupby('cabang')['omzet'].sum()", desc: "GroupBy, Merge anti fan-out, pivot table, dan reporting.", href: "/tracks" },
  { tier: 4, badge: "Tier 4", title: "ETL & Arsitektur", conceptExpr: "yield + dataclass", pythonCode: "@dataclass\nclass Transaksi: ...", desc: "Generator, functools, dataclass, dan pipeline ETL.", href: "/labs/etl" },
  { tier: 5, badge: "Tier 5", title: "Engineering Pro", conceptExpr: "O(n) + Decimal", pythonCode: "grid = np.round(rate * modal, 2)", desc: "OOP/Protocol, Decimal finance, NumPy matrix, dan Big-O.", href: "/labs/engine" },
];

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
    <main className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6 sm:py-14">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            CPython 3.13 WASM · Grader 5 Dimensi
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-5xl sm:leading-[1.1]">
            Kuasai Python dari <span className="text-[var(--color-primary)]">Nol</span> hingga{" "}
            <span className="text-[var(--color-accent)]">Engineering Pro</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--color-muted-foreground)] sm:text-base">
            Bootcamp interaktif pribadi dengan sandbox CPython langsung di browser, maskot Bari,
            Shadow Text, Execution X-Ray, dan 152 cabang misi dataset bisnis Indonesia.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/learn/0/t0-01-variabel-aritmetika"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-[var(--color-on-primary)] shadow-sm hover:opacity-90"
            >
              Mulai Misi Pertama
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/placement"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--color-primary)]"
            >
              Tes Penempatan (8 Soal)
            </Link>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <BariMascot mood="waving" size="sm" />
            <p className="text-xs text-[var(--color-muted-foreground)]">
              <strong className="text-[var(--color-foreground)]">Bari:</strong> Coba ubah kode di
              samping dan klik Jalankan Live tanpa perlu login!
            </p>
          </div>
        </div>

        <HeroMiniPython />
      </section>

      <section className="grid grid-cols-2 gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 sm:grid-cols-4">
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
      </section>

      <PythonMorphExplorer />

      <section className="space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[var(--color-foreground)]">
            Peta Perjalanan Tier 0 → Tier 5
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
            Kurikulum terstruktur dari sintaks dasar hingga optimasi dan arsitektur Python.
          </p>
        </div>
        <ScrollJourneyTimeline items={JOURNEY_NODES} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <SpotlightCard className="h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 transition-colors hover:border-[var(--color-primary)]">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/12 text-[var(--color-primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-[var(--color-foreground)]">{card.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
                  {card.desc}
                </p>
              </SpotlightCard>
            </Link>
          );
        })}
      </section>
    </main>
  );
}
