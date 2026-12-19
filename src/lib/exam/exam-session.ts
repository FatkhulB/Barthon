import { hashSeed, mulberry32 } from "@/lib/python";

export interface ExamPlan {
  seed: string;
  missionIds: string[];
  timeLimitSec: number;
  senseiLocked: true;
}

export interface ExamTaskResult {
  missionId: string;
  stars: 0 | 1 | 2 | 3;
}

export interface ReadinessReport {
  totalTasks: number;
  passedTasks: number;
  totalStars: number;
  maxStars: number;
  scorePct: number;
  band: "ready" | "almost" | "needs_review";
  weakMissionIds: string[];
}

export function buildExamPlan(input: {
  poolIds: string[];
  seed: string;
  count?: number;
  timeLimitSec?: number;
}): ExamPlan {
  const rng = mulberry32(hashSeed(input.seed));
  const pool = [...input.poolIds];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const count = Math.max(1, Math.min(input.count ?? 6, pool.length));
  return {
    seed: input.seed,
    missionIds: pool.slice(0, count),
    timeLimitSec: input.timeLimitSec ?? 25 * 60,
    senseiLocked: true,
  };
}

export function computeReadinessReport(results: ExamTaskResult[]): ReadinessReport {
  const totalTasks = results.length;
  const maxStars = totalTasks * 3;
  const totalStars = results.reduce((acc, r) => acc + r.stars, 0);
  const passedTasks = results.filter((r) => r.stars >= 2).length;
  const scorePct = maxStars > 0 ? Math.round((totalStars / maxStars) * 100) : 0;
  const band: ReadinessReport["band"] =
    scorePct >= 80 ? "ready" : scorePct >= 55 ? "almost" : "needs_review";
  const weakMissionIds = results.filter((r) => r.stars < 2).map((r) => r.missionId);

  return {
    totalTasks,
    passedTasks,
    totalStars,
    maxStars,
    scorePct,
    band,
    weakMissionIds,
  };
}
