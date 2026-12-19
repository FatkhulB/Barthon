"use client";

import React from "react";
import { X } from "lucide-react";
import type { TierMeta } from "@/lib/catalog";
import { BariMascot } from "./BariMascot";

interface TierOnboardingModalProps {
  open: boolean;
  tier: TierMeta;
  title: string;
  tagline: string;
  onClose: () => void;
}

export function TierOnboardingModal({
  open,
  tier,
  title,
  tagline,
  onClose,
}: TierOnboardingModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Selamat datang di Tier ${tier.tier}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup orientasi tier"
          className="absolute top-3 right-3 rounded-lg p-1.5 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex justify-center">
          <BariMascot mood="waving" size="lg" />
        </div>
        <div className="mt-3 inline-flex rounded-full bg-[var(--color-primary)]/12 px-3 py-0.5 text-xs font-bold text-[var(--color-primary)]">
          Tier {tier.tier}
        </div>
        <h3 className="mt-2 text-lg font-bold text-[var(--color-foreground)]">{title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-muted-foreground)]">
          {tagline}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-[var(--color-on-primary)] hover:opacity-90"
        >
          Mulai Misi
        </button>
      </div>
    </div>
  );
}
