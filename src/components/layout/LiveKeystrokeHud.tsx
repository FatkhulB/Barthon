"use client";

import React, { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";

interface LiveKeystrokeHudProps {
  enabled: boolean;
}

export function LiveKeystrokeHud({ enabled }: LiveKeystrokeHudProps) {
  const [combo, setCombo] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const handleKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key !== "F4") return;
      const parts: string[] = [];
      if (e.metaKey) parts.push("Cmd");
      if (e.ctrlKey) parts.push("Ctrl");
      if (e.altKey) parts.push("Alt");
      if (e.shiftKey) parts.push("Shift");
      if (!["Control", "Meta", "Alt", "Shift"].includes(e.key)) {
        parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
      }
      if (parts.length === 0) return;
      setCombo(parts.join(" + "));
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setCombo(null), 1600);
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      if (timer) clearTimeout(timer);
    };
  }, [enabled]);

  if (!enabled || !combo) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 inline-flex items-center gap-2 rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-card)]/95 px-3 py-2 text-xs font-bold shadow-lg backdrop-blur-sm"
    >
      <Keyboard className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
      <span className="tabular-cell text-[var(--color-foreground)]">{combo}</span>
    </div>
  );
}
