"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Compass, FlaskConical, Search, Stethoscope, Swords, Trophy, X } from "lucide-react";
import { defaultCatalog } from "@/data";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: string;
  icon: React.ReactNode;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const pages: PaletteItem[] = [
      { id: "p-dash", label: "Dashboard Progres", hint: "/dashboard", href: "/dashboard", group: "Navigasi", icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-tracks", label: "Jalur & Career Labs", hint: "/tracks", href: "/tracks", group: "Navigasi", icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-learn", label: "Python Studio (/learn)", hint: "/learn", href: "/learn", group: "Navigasi", icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-dojo", label: "Shortcut Dojo", hint: "/dojo", href: "/dojo", group: "Latihan", icon: <Swords className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-clinic", label: "Broken Python Clinic", hint: "/clinic", href: "/clinic", group: "Latihan", icon: <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-drill", label: "Daily Drill (FSRS)", hint: "/drill", href: "/drill", group: "Latihan", icon: <Swords className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-labs", label: "Bootcamp Labs", hint: "/labs", href: "/labs", group: "Lab", icon: <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-pb", label: "Python Playbook (91)", hint: "/playbook", href: "/playbook", group: "Referensi", icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-cap", label: "Capstone Projects", hint: "/capstone", href: "/capstone", group: "Proyek", icon: <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-exam", label: "Mock Exam", hint: "/exam", href: "/exam", group: "Latihan", icon: <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-lb", label: "Leaderboard", hint: "/leaderboard", href: "/leaderboard", group: "Komunitas", icon: <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: "p-set", label: "Pengaturan & Akun", hint: "/settings", href: "/settings", group: "Sistem", icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
    ];
    const missions = defaultCatalog.listMissions().map((m) => ({
      id: `m-${m.id}`,
      label: `${m.moduleCode} — ${defaultCatalog.copy(m.titleId, m.copyParams)}`,
      hint: `Tier ${m.tier}`,
      href: `/learn/${m.tier}/${m.slug}`,
      group: "Misi",
      icon: <Compass className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />,
    }));
    const playbook = defaultCatalog.playbook().slice(0, 40).map((p) => ({
      id: `pb-${p.slug}`,
      label: p.name,
      hint: p.category,
      href: `/playbook/${p.slug}`,
      group: "Playbook",
      icon: <BookOpen className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />,
    }));
    return [...pages, ...missions, ...playbook];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter((item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q))
      .slice(0, 16);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Palet perintah Barthon"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari misi, lab, fungsi Playbook, atau halaman..."
            className="w-full bg-transparent text-sm text-[var(--color-foreground)] outline-none placeholder:text-[var(--color-muted-foreground)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup palet perintah"
            className="rounded p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-[var(--color-muted-foreground)]">
              Tidak ada hasil cocok.
            </li>
          ) : (
            filtered.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(item.href);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--color-muted)]"
                >
                  <span className="flex items-center gap-2 font-semibold text-[var(--color-foreground)]">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  <span className="tabular-cell text-[10px] text-[var(--color-muted-foreground)]">
                    {item.hint}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
