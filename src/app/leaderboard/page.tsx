import React from "react";
import { Trophy } from "lucide-react";
import { LeaderboardView } from "@/components/leaderboard/LeaderboardView";

export default function LeaderboardPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)]/15 px-3 py-1 text-xs font-bold text-[var(--color-accent)]">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          Opt-in Community Ranking
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Leaderboard</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Peringkat peserta Barthon berdasarkan XP, streak harian, dan total bintang.
        </p>
      </div>
      <LeaderboardView />
    </main>
  );
}
