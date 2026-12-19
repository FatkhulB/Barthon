import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const missionProgressSchema = z.object({
  missionId: z.string().min(1),
  bestStars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  bestEfficiencyScore: z.number().int().min(0).max(100),
  attemptsCount: z.number().int().min(0),
  isBoss: z.boolean().optional(),
  firstCompletedAt: z.string().optional(),
  lastAttemptAt: z.string(),
});

export type MissionProgress = z.infer<typeof missionProgressSchema>;

export interface MissionProgressRow {
  user_id: string;
  mission_id: string;
  best_stars: number;
  best_efficiency_score: number;
  attempts_count: number;
  first_completed_at: string | null;
  last_attempt_at: string;
}

export function sanitizeMissionProgress(raw: unknown): MissionProgress | null {
  const parsed = missionProgressSchema.safeParse(raw);
  if (!parsed.success) return null;
  const firstCompletedAt = normalizeIsoTimestamp(parsed.data.firstCompletedAt);
  const lastAttemptAt =
    normalizeIsoTimestamp(parsed.data.lastAttemptAt) ?? new Date(0).toISOString();
  return {
    ...parsed.data,
    ...(firstCompletedAt ? { firstCompletedAt } : {}),
    lastAttemptAt,
  };
}

export function toMissionProgressRow(
  userId: string,
  progress: MissionProgress,
): MissionProgressRow {
  return {
    user_id: userId,
    mission_id: progress.missionId,
    best_stars: progress.bestStars,
    best_efficiency_score: progress.bestEfficiencyScore,
    attempts_count: progress.attemptsCount,
    first_completed_at: progress.firstCompletedAt ?? null,
    last_attempt_at: progress.lastAttemptAt,
  };
}

export function fromMissionProgressRow(
  row: Partial<MissionProgressRow>,
): MissionProgress | null {
  return sanitizeMissionProgress({
    missionId: row.mission_id,
    bestStars: Math.min(3, Math.max(0, Number(row.best_stars ?? 0))),
    bestEfficiencyScore: Math.min(100, Math.max(0, Math.round(Number(row.best_efficiency_score ?? 0)))),
    attemptsCount: Math.max(0, Math.round(Number(row.attempts_count ?? 0))),
    firstCompletedAt: row.first_completed_at ?? undefined,
    lastAttemptAt: row.last_attempt_at ?? new Date(0).toISOString(),
  });
}
