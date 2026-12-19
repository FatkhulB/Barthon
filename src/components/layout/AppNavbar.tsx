"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  BookOpen,
  Cloud,
  Code2,
  Compass,
  Flame,
  FlaskConical,
  Menu,
  Moon,
  Search,
  Settings,
  Stethoscope,
  Sun,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";

interface AppNavbarProps {
  onOpenPalette: () => void;
  onOpenCloud: () => void;
}

const PRIMARY_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: Compass },
  { href: "/tracks", label: "Jalur", icon: Code2 },
  { href: "/learn", label: "Studio", icon: Code2 },
  { href: "/labs", label: "Labs", icon: FlaskConical },
  { href: "/playbook", label: "Playbook", icon: BookOpen },
];

const MORE_LINKS = [
  { href: "/dojo", label: "Shortcut Dojo", icon: Swords },
  { href: "/clinic", label: "Python Clinic", icon: Stethoscope },
  { href: "/drill", label: "Daily Drill", icon: Flame },
  { href: "/capstone", label: "Capstones", icon: Trophy },
  { href: "/exam", label: "Mock Exam", icon: Trophy },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/placement", label: "Placement Test", icon: Compass },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export function AppNavbar({ onOpenPalette, onOpenCloud }: AppNavbarProps) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { summary } = useProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-background)]/90 backdrop-blur-md">
      <nav
        aria-label="Navigasi utama Barthon"
        className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)]">
              <Code2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base text-[var(--color-foreground)]">
              Bar<span className="text-[var(--color-accent)]">thon</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {PRIMARY_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-[var(--color-primary)]/12 text-[var(--color-primary)]"
                      : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/dojo"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              Dojo
            </Link>
            <Link
              href="/clinic"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
            >
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              Clinic
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="tabular-cell hidden items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1 text-[11px] font-semibold sm:inline-flex">
            <span className="inline-flex items-center gap-1 text-[var(--color-accent)]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {summary.streakCurrent}
            </span>
            <span className="text-[var(--color-border)]">|</span>
            <span className="text-[var(--color-primary)]">{summary.xpTotal} XP</span>
          </div>

          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Cari cepat (Ctrl+K)"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={onOpenCloud}
            aria-label="Akun Cloud & Sinkronisasi"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-primary)] hover:bg-[var(--color-muted)]"
          >
            <Cloud className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label="Ganti tema terang atau gelap"
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu navigasi lainnya"
            aria-expanded={menuOpen}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 shadow-lg sm:px-6">
          <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-2 sm:grid-cols-4">
            {[...PRIMARY_LINKS, ...MORE_LINKS].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
