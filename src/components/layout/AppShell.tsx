"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isFocusedRoute } from "@/lib/learning/chapter-labels";
import { useProgress } from "@/lib/progress";
import { CloudAccountModal } from "@/components/auth/CloudAccountModal";
import { AppNavbar } from "./AppNavbar";
import { BottomTabBar } from "./BottomTabBar";
import { CommandPalette } from "./CommandPalette";
import { LiveKeystrokeHud } from "./LiveKeystrokeHud";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const focused = isFocusedRoute(pathname);
  const { state } = useProgress();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [hudEnabled] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
        setCloudOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(
      Boolean(state.preferences.reducedMotion),
    );
  }, [state.preferences.reducedMotion]);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppNavbar
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenCloud={() => setCloudOpen(true)}
      />
      <div className={focused ? "flex-1" : "flex-1 pb-20 lg:pb-0"}>{children}</div>
      <BottomTabBar />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <CloudAccountModal open={cloudOpen} onClose={() => setCloudOpen(false)} />
      <LiveKeystrokeHud enabled={hudEnabled} />
    </div>
  );
}
