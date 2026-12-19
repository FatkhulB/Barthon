"use client";

import React from "react";
import { X } from "lucide-react";
import { CloudAuthSection } from "./CloudAuthSection";

interface CloudAccountModalProps {
  open: boolean;
  onClose: () => void;
}

export function CloudAccountModal({ open, onClose }: CloudAccountModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Akun Cloud Barthon"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-background)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal akun cloud"
          className="absolute top-3 right-3 rounded-lg p-1.5 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 className="mb-3 text-base font-bold text-[var(--color-foreground)]">
          Akun & Sinkronisasi
        </h2>
        <CloudAuthSection />
      </div>
    </div>
  );
}
