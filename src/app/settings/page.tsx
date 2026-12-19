"use client";

import React, { useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Download, Settings, Trash2, Upload } from "lucide-react";
import { syncBundleSchema } from "@/lib/entities";
import { useProgress } from "@/lib/progress";
import { CloudAuthSection } from "@/components/auth/CloudAuthSection";

export default function SettingsPage() {
  const { state, record, replaceState, resetAll } = useProgress();
  const { theme, setTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const prefs = state.preferences;

  const updatePref = (patch: Partial<typeof prefs>) => {
    record({ type: "preferences_updated", patch });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barthon-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Backup JSON berhasil diunduh.");
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = syncBundleSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        setNotice("Format file backup JSON tidak valid.");
        return;
      }
      replaceState(parsed.data);
      setNotice("Backup JSON berhasil dipulihkan!");
    } catch {
      setNotice("Gagal membaca file backup JSON.");
    }
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan & Akun</h1>
      </div>

      <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 text-sm">
        <div>
          <label htmlFor="displayName" className="block text-xs font-bold text-[var(--color-muted-foreground)]">
            Nama Tampilan
          </label>
          <input
            id="displayName"
            value={prefs.displayName}
            onChange={(e) => updatePref({ displayName: e.target.value })}
            maxLength={60}
            className="mt-1 w-full rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs outline-none focus:border-[var(--color-ring)]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <span className="block text-xs font-bold text-[var(--color-muted-foreground)]">Gaya Kode</span>
            <select
              aria-label="Gaya kode Python"
              value={prefs.styleMode}
              onChange={(e) => updatePref({ styleMode: e.target.value as "concise" | "typed" })}
              className="mt-1 w-full rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-2.5 py-2 text-xs"
            >
              <option value="concise">Concise (Ringkas)</option>
              <option value="typed">Typed (PEP-484)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold text-[var(--color-muted-foreground)]">Keymap OS</span>
            <select
              aria-label="Keymap sistem operasi"
              value={prefs.osKeymap}
              onChange={(e) => updatePref({ osKeymap: e.target.value as "win" | "mac" })}
              className="mt-1 w-full rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-2.5 py-2 text-xs"
            >
              <option value="mac">macOS (Cmd)</option>
              <option value="win">Windows / Linux (Ctrl)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold text-[var(--color-muted-foreground)]">Tema</span>
            <select
              aria-label="Tema antarmuka"
              value={theme ?? prefs.theme}
              onChange={(e) => {
                const next = e.target.value as "light" | "dark" | "system";
                setTheme(next);
                updatePref({ theme: next });
              }}
              className="mt-1 w-full rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-2.5 py-2 text-xs"
            >
              <option value="light">Light (Precision Paper)</option>
              <option value="dark">Dark (Slate OLED)</option>
              <option value="system">Ikuti Sistem</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--color-border)] pt-3 text-xs">
          <label className="flex items-center justify-between gap-3">
            <span>Efek audio halus (Shortcut Dojo)</span>
            <input
              type="checkbox"
              checked={prefs.audioEnabled}
              onChange={(e) => updatePref({ audioEnabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            <span>Kurangi animasi (Reduced Motion)</span>
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => updatePref({ reducedMotion: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
          </label>
          <label className="flex items-center justify-between gap-3">
            <span>Tampilkan profil saya di Leaderboard publik (Opt-in)</span>
            <input
              type="checkbox"
              checked={prefs.leaderboardOptIn}
              onChange={(e) => updatePref({ leaderboardOptIn: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
          </label>
        </div>
      </section>

      <CloudAuthSection />

      <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-sm font-bold">Cadangan Data Lokal</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            Ekspor JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            Impor JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImport(f);
            }}
          />
          <button
            type="button"
            onClick={async () => {
              await resetAll();
              setNotice("Data lokal di browser telah direset.");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-destructive)]/40 px-3 py-2 text-xs font-semibold text-[var(--color-destructive)] hover:bg-[var(--color-destructive)]/10"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Data Lokal
          </button>
        </div>
        {notice && (
          <p role="status" className="text-xs font-medium text-[var(--color-primary)]">
            {notice}
          </p>
        )}
      </section>
    </main>
  );
}
