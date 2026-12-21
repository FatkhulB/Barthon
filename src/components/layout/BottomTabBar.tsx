"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, Map, Trophy, User } from "lucide-react";
import { isFocusedRoute } from "@/lib/learning/chapter-labels";
import { cn } from "@/lib/utils";

export const PRIMARY_NAV_ITEMS = [
  {
    href: "/tracks",
    label: "Belajar",
    icon: Map,
    match: ["/tracks", "/learn", "/placement"],
  },
  {
    href: "/labs",
    label: "Latihan",
    icon: FlaskConical,
    match: ["/labs", "/dojo", "/clinic", "/drill", "/capstone", "/exam", "/playbook"],
  },
  {
    href: "/leaderboard",
    label: "Peringkat",
    icon: Trophy,
    match: ["/leaderboard"],
  },
  {
    href: "/dashboard",
    label: "Profil",
    icon: User,
    match: ["/dashboard", "/settings"],
  },
] as const;

export function isNavItemActive(pathname: string, match: readonly string[]): boolean {
  return match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function BottomTabBar() {
  const pathname = usePathname() ?? "";
  if (isFocusedRoute(pathname)) return null;

  return (
    <nav
      aria-label="Navigasi bawah Barthon"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-card)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-14 max-w-lg grid-cols-4">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.match);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
                active
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
              )}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={active ? 2.25 : 1.75}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
