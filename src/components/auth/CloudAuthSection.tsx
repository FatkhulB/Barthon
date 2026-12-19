"use client";

import React, { useState } from "react";
import { Cloud, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { useProgress } from "@/lib/progress";
import { getBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function CloudAuthSection() {
  const { state, replaceState } = useProgress();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured || !email.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const supabase = getBrowserSupabaseClient();
      if (!supabase) throw new Error("Klien Supabase tidak tersedia.");
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setStatus("Tautan masuk telah dikirim ke email Anda.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Gagal mengirim tautan masuk.");
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/sync/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientSyncId: `web-${Date.now()}`,
          bundle: state,
        }),
      });
      const json = (await res.json()) as {
        mode?: string;
        message?: string;
        error?: string;
        merged?: typeof state;
      };
      if (!res.ok) throw new Error(json.error ?? "Sinkronisasi gagal.");
      if (json.mode === "local_only") {
        setStatus(json.message ?? "Mode lokal aktif.");
      } else if (json.merged) {
        replaceState(json.merged);
        setStatus("Sinkronisasi cloud berhasil digabung!");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Sinkronisasi gagal.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getBrowserSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    setStatus("Keluar dari sesi cloud. Data lokal tetap aman.");
  };

  return (
    <section className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex items-center gap-2">
        <Cloud className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
        <h3 className="text-sm font-bold text-[var(--color-foreground)]">
          Sinkronisasi Cloud Supabase
        </h3>
      </div>

      {!configured ? (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs text-[var(--color-muted-foreground)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
          <span>
            Mode <strong>100% Local Sandbox</strong> aktif. Semua progres tersimpan aman di Dexie
            (IndexedDB) browser Anda tanpa memerlukan akun cloud.
          </span>
        </div>
      ) : (
        <form onSubmit={handleMagicLink} className="flex flex-wrap gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="min-w-[200px] flex-1 rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs outline-none focus:border-[var(--color-ring)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
          >
            Kirim Magic Link
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleSyncNow}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          Sinkronkan Sekarang
        </button>
        {configured && (
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        )}
      </div>

      {status && (
        <p role="status" className="text-xs font-medium text-[var(--color-primary)]">
          {status}
        </p>
      )}
    </section>
  );
}
