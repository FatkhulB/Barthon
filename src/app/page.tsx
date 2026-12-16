import { Code2, Flame, Sparkles, Terminal } from "lucide-react";
import {
  BariCompanionBanner,
  BariMascot,
} from "@/components/mascot/BariMascot";
import { BARI_MOODS } from "@/components/mascot/bari-types";
import {
  ParallaxBackdrop,
  SpotlightCard,
} from "@/components/motion/MotionPrimitives";
import { formatNumberId, formatRupiahId } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="relative min-h-dvh overflow-x-hidden px-4 py-12 sm:px-8">
      <ParallaxBackdrop />

      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Precision REPL × Tactile Mastery</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-foreground)] sm:text-4xl">
            Barthon — Personal Interactive Python Bootcamp &amp; Practice Lab
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-muted-foreground)] sm:text-base">
            Fondasi UI Barthon aktif dengan palet{" "}
            <span className="font-semibold text-[var(--color-primary)]">
              Cobalt-Cyan
            </span>{" "}
            dan{" "}
            <span className="font-semibold text-[var(--color-accent)]">
              Warm Python Gold
            </span>
            , tipografi{" "}
            <code className="tabular-cell rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-xs">
              JetBrains Mono
            </code>
            , serta maskot interaktif Bari.
          </p>
        </header>

        <BariCompanionBanner
          mood="waving"
          title="Bari Coach · Python 3.12+"
          message="Selamat datang di Barthon! Klik Bari kapan saja untuk tip Python cepat."
        />

        <section className="grid gap-4 sm:grid-cols-2">
          <SpotlightCard className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--color-primary)] uppercase">
              <Code2 className="h-4 w-4" aria-hidden="true" />
              <span>Token &amp; Tabular Check</span>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-[var(--color-muted)] px-3 py-2">
                <span className="text-[var(--color-muted-foreground)]">
                  Format Angka ID
                </span>
                <span className="tabular-cell font-semibold text-[var(--color-foreground)]">
                  {formatNumberId(1234567.5)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[var(--color-muted)] px-3 py-2">
                <span className="text-[var(--color-muted-foreground)]">
                  Format Rupiah ID
                </span>
                <span className="tabular-cell font-semibold text-[var(--color-accent)]">
                  {formatRupiahId(150000)}
                </span>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--color-accent)] uppercase">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>7 Ekspresi Bari</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {BARI_MOODS.map((mood) => (
                <div
                  key={mood}
                  className="flex flex-col items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-2"
                >
                  <BariMascot mood={mood} size="sm" />
                  <span className="tabular-cell text-[10px] font-medium text-[var(--color-muted-foreground)]">
                    {mood}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </section>

        <footer className="flex items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>Chassis Barthon siap untuk modul kurikuler dan Python Sandbox.</span>
        </footer>
      </div>
    </main>
  );
}
