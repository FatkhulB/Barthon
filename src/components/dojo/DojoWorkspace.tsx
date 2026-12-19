"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Flame, Keyboard, RotateCcw, Swords } from "lucide-react";
import { defaultCatalog } from "@/data";
import { computeDojoScore, eventToComboTokens, matchKeyCombo } from "@/lib/dojo";
import { useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";

export function DojoWorkspace() {
  const { state, record } = useProgress();
  const arenas = useMemo(() => defaultCatalog.dojoArenas(), []);
  const [arenaSlug, setArenaSlug] = useState(arenas[0]?.slug ?? "");
  const [osMode, setOsMode] = useState<"win" | "mac">(state.preferences.osKeymap);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [promptStart, setPromptStart] = useState(() => Date.now());
  const [sessionStart, setSessionStart] = useState(() => Date.now());
  const [done, setDone] = useState(false);

  const arena = arenas.find((a) => a.slug === arenaSlug) ?? arenas[0];
  const prompt = arena?.prompts[idx];

  const resetArena = (nextSlug: string) => {
    setArenaSlug(nextSlug);
    setIdx(0);
    setTyped("");
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setCorrectCount(0);
    setDone(false);
    const now = Date.now();
    setPromptStart(now);
    setSessionStart(now);
  };

  const advance = (correct: boolean) => {
    if (!arena || !prompt) return;
    const elapsed = Math.max(100, Date.now() - promptStart);
    const result = computeDojoScore({
      correct,
      combo: correct ? combo + 1 : 0,
      elapsedMs: elapsed,
      targetTimeMs: prompt.targetTimeMs,
    });
    const nextScore = score + result.points;
    const nextBest = Math.max(bestCombo, result.nextCombo);
    const nextCorrect = correctCount + (correct ? 1 : 0);
    setScore(nextScore);
    setCombo(result.nextCombo);
    setBestCombo(nextBest);
    setCorrectCount(nextCorrect);
    setTyped("");
    setPromptStart(Date.now());

    if (idx + 1 >= arena.prompts.length) {
      setDone(true);
      record({
        type: "dojo_combo",
        arenaSlug: arena.slug,
        score: nextScore,
        bestCombo: nextBest,
        timeMs: Math.max(500, Date.now() - sessionStart),
        accuracyPct: Math.round((nextCorrect / arena.prompts.length) * 100),
      });
    } else {
      setIdx(idx + 1);
    }
  };

  useEffect(() => {
    if (!prompt || prompt.kind !== "shortcut" || done) return;
    const expected = osMode === "mac" ? prompt.macCombo : prompt.winCombo;
    if (!expected?.length) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (["Control", "Meta", "Alt", "Shift"].includes(e.key)) return;
      const tokens = eventToComboTokens(e);
      if (matchKeyCombo(tokens, expected)) {
        e.preventDefault();
        advance(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!arena) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {arenas.map((a) => (
            <button
              key={a.slug}
              type="button"
              onClick={() => resetArena(a.slug)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                a.slug === arena.slug
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]",
              )}
            >
              {defaultCatalog.copy(a.titleId)}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-0.5 text-xs">
          {(["mac", "win"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setOsMode(m)}
              className={cn(
                "rounded-md px-2.5 py-1 font-semibold uppercase",
                osMode === m
                  ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              {m === "mac" ? "macOS" : "Win/Linux"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-center">
          <div className="text-[11px] text-[var(--color-muted-foreground)]">Skor</div>
          <div className="tabular-cell text-xl font-bold text-[var(--color-primary)]">{score}</div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] text-[var(--color-muted-foreground)]">
            <Flame className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            Combo
          </div>
          <div className="tabular-cell text-xl font-bold text-[var(--color-accent)]">{combo}x</div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-center">
          <div className="text-[11px] text-[var(--color-muted-foreground)]">Progres</div>
          <div className="tabular-cell text-xl font-bold">
            {done ? arena.prompts.length : idx + 1}/{arena.prompts.length}
          </div>
        </div>
      </div>

      {done ? (
        <div className="rounded-2xl border border-[var(--color-success)]/40 bg-[var(--color-card)] p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--color-success)]" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-bold">Arena Selesai!</h2>
          <p className="tabular-cell mt-1 text-sm text-[var(--color-muted-foreground)]">
            Skor: {score} · Best Combo: {bestCombo}x · Akurasi:{" "}
            {Math.round((correctCount / arena.prompts.length) * 100)}%
          </p>
          <button
            type="button"
            onClick={() => resetArena(arena.slug)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Main Lagi
          </button>
        </div>
      ) : prompt ? (
        <div className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary)]">
              {prompt.kind === "shortcut" ? (
                <Keyboard className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Swords className="h-4 w-4" aria-hidden="true" />
              )}
              {prompt.kind === "shortcut" ? "Tekan Pintasan Keyboard" : "Ketik Snippet Pythonic"}
            </span>
            <span className="tabular-cell text-[var(--color-muted-foreground)]">
              Target {(prompt.targetTimeMs / 1000).toFixed(1)} dtk
            </span>
          </div>
          <h2 className="text-lg font-bold text-[var(--color-foreground)]">
            {defaultCatalog.copy(prompt.instructionId)}
          </h2>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            {defaultCatalog.copy(prompt.contextHintId)}
          </p>

          {prompt.kind === "shortcut" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--color-primary)]/40 bg-[var(--color-sheet-surface)] p-4">
              <kbd className="tabular-cell rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-sm font-bold text-[var(--color-primary)]">
                {osMode === "mac" ? prompt.displayMac : prompt.displayWin}
              </kbd>
              <button
                type="button"
                onClick={() => advance(true)}
                className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-[var(--color-on-primary)]"
              >
                Simulasikan Cocok
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {prompt.expectedCode && (
                <div className="tabular-cell rounded-lg bg-[var(--color-muted)] px-3 py-2 text-xs text-[var(--color-muted-foreground)]">
                  Target: <strong className="text-[var(--color-foreground)]">{prompt.expectedCode}</strong>
                </div>
              )}
              <input
                autoFocus
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  if (
                    prompt.expectedCode &&
                    e.target.value.trim() === prompt.expectedCode.trim()
                  ) {
                    advance(true);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && prompt.expectedCode) {
                    advance(typed.trim() === prompt.expectedCode.trim());
                  }
                }}
                placeholder="Ketik snippet Python di sini..."
                className="tabular-cell w-full rounded-xl border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-4 py-3 text-sm outline-none focus:border-[var(--color-ring)]"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => advance(false)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-[var(--color-muted-foreground)]"
            >
              Lewati Prompt
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
