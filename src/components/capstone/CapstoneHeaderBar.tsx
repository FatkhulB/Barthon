"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileCode2, Upload } from "lucide-react";

interface CapstoneHeaderBarProps {
  title: string;
  subtitle: string;
  completedCount: number;
  totalTasks: number;
  onExportPy: () => void;
  onExportIpynb: () => void;
  onImportFile: (file: File) => void;
}

export function CapstoneHeaderBar({
  title,
  subtitle,
  completedCount,
  totalTasks,
  onExportPy,
  onExportIpynb,
  onImportFile,
}: CapstoneHeaderBarProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <Link
        href="/capstone"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Semua Capstone
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-accent)]">
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            Progres {completedCount} / {totalTasks} Tugas
          </div>
          <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
          <p className="text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            Ekspor .py
          </button>
          <button
            type="button"
            onClick={onExportIpynb}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            Ekspor .ipynb
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-[var(--color-on-primary)]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Impor
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".py,.ipynb"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportFile(f);
            }}
          />
        </div>
      </div>
    </header>
  );
}
