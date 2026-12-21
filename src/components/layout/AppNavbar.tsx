"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronDown,
  Cloud,
  Code2,
  Compass,
  Flame,
  Moon,
  Search,
  Settings,
  Sun,
  UserCircle2,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CHAPTER_JUMP_LINKS,
  isFocusedRoute,
} from "@/lib/learning/chapter-labels";
import { useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { isNavItemActive, PRIMARY_NAV_ITEMS } from "./BottomTabBar";

interface AppNavbarProps {
  onOpenPalette: () => void;
  onOpenCloud: () => void;
}

export function AppNavbar({ onOpenPalette, onOpenCloud }: AppNavbarProps) {
  const pathname = usePathname() ?? "";
  const focused = isFocusedRoute(pathname);
  const { resolvedTheme, setTheme } = useTheme();
  const { state, summary, record } = useProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const isDark = mounted && resolvedTheme === "dark";
  const audioEnabled = Boolean(state.preferences.audioEnabled);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-card)]/95 backdrop-blur-md">
      <nav
        aria-label="Navigasi utama Barthon"
        className={cn(
          "mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-3 sm:px-6",
          focused ? "h-11" : "h-14",
        )}
      >
        <div className="flex min-w-0 items-center gap-5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-bold tracking-tight"
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-sm",
                focused ? "h-7 w-7" : "h-8 w-8",
              )}
            >
              <Code2 className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className={cn("text-[var(--color-foreground)]", focused ? "text-sm" : "text-base")}>
              Bar<span className="text-[var(--color-accent)]">thon</span>
            </span>
          </Link>

          {!focused && (
            <div className="hidden h-14 items-stretch gap-1 lg:flex">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isNavItemActive(pathname, item.match);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 px-3 text-sm font-semibold transition-colors",
                      active
                        ? "text-[var(--color-primary)] after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-[var(--color-primary)]"
                        : "text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
                    )}
                  >
                    <Icon
                      className="h-4 w-4"
                      strokeWidth={active ? 2.2 : 1.75}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Cari materi atau perintah (Ctrl+K)"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold text-[var(--color-muted-foreground)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-foreground)]",
              focused ? "min-h-8 py-1" : "hidden min-h-9 py-1.5 lg:inline-flex",
            )}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={focused ? "hidden sm:inline" : "inline"}>Cari</span>
            {!focused && (
              <kbd className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-[10px] font-medium">
                Ctrl+K
              </kbd>
            )}
          </button>

          <div
            className={cn(
              "tabular-cell items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-bold",
              focused ? "hidden min-h-8 py-0.5 sm:inline-flex" : "inline-flex min-h-9 py-1",
            )}
            aria-label={`Streak ${summary.streakCurrent} hari dan ${summary.xpTotal} XP`}
          >
            <span className="inline-flex items-center gap-1 text-[var(--color-accent)]">
              <Flame className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
              {summary.streakCurrent}
            </span>
            {!focused && (
              <>
                <span className="text-[var(--color-border)]">|</span>
                <span className="text-[var(--color-primary)]">{summary.xpTotal} XP</span>
              </>
            )}
          </div>

          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Menu akun dan pengaturan"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)]",
                focused ? "min-h-8 py-1" : "min-h-[44px] py-1.5 sm:min-h-9",
              )}
            >
              <UserCircle2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Akun</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Opsi akun Barthon"
                className="absolute right-0 mt-2 w-64 origin-top-right overflow-y-auto overscroll-contain rounded-2xl border border-transparent bg-[var(--color-card)] p-2 shadow-[0_0_0_1px_var(--color-border),0_12px_32px_rgba(15,23,42,0.18)]"
                style={{ maxHeight: "min(75dvh, 460px)" }}
              >
                <div className="border-b border-[var(--color-border)] px-2.5 py-2">
                  <p className="truncate text-xs font-bold text-[var(--color-foreground)]">
                    {state.preferences.displayName}
                  </p>
                  <p className="tabular-cell text-[11px] text-[var(--color-muted-foreground)]">
                    Level {summary.levelInfo.level} · {summary.xpTotal} XP
                  </p>
                </div>

                <div className="space-y-0.5 py-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPalette();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)] lg:hidden"
                  >
                    <Search className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    Cari cepat
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCloud();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <Cloud className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    Cloud & Sinkronisasi
                  </button>

                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={isDark}
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                    className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {isDark ? (
                        <Sun className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                      ) : (
                        <Moon className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                      )}
                      Mode Gelap
                    </span>
                    <span className="text-[11px] font-bold text-[var(--color-muted-foreground)]">
                      {isDark ? "Aktif" : "Mati"}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={audioEnabled}
                    onClick={() =>
                      record({
                        type: "preferences_updated",
                        patch: { audioEnabled: !audioEnabled },
                      })
                    }
                    className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {audioEnabled ? (
                        <Volume2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
                      )}
                      Efek Suara
                    </span>
                    <span className="text-[11px] font-bold text-[var(--color-muted-foreground)]">
                      {audioEnabled ? "Aktif" : "Mati"}
                    </span>
                  </button>
                </div>

                <div className="border-t border-[var(--color-border)] px-2 py-2">
                  <p className="mb-1.5 px-1 text-[10px] font-bold tracking-wider text-[var(--color-muted-foreground)] uppercase">
                    Lompat ke Bab
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {CHAPTER_JUMP_LINKS.map((chap) => (
                      <Link
                        key={chap.tier}
                        role="menuitem"
                        href={chap.href}
                        onClick={() => setMenuOpen(false)}
                        className="tabular-cell inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[11px] font-bold text-[var(--color-foreground)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                      >
                        {chap.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[var(--color-border)] pt-1.5">
                  <Link
                    role="menuitem"
                    href="/placement"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <Compass className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                    Tes Penempatan
                  </Link>
                  <Link
                    role="menuitem"
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
                  >
                    <Settings className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
                    Pengaturan
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
