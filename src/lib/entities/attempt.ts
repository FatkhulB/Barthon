import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const missionAttemptSchema = z.object({
  localAttemptId: z.string().min(1),
  missionId: z.string().min(1),
  submittedCode: z.string(),
  diagnosticCodes: z.array(z.string()).default([]),
  starsEarned: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  durationMs: z.number().int().min(0),
  hintsUsed: z.number().int().min(0),
  createdAt: z.string(),
});

export type MissionAttempt = z.infer<typeof missionAttemptSchema>;

export interface MissionAttemptRow {
  user_id: string;
  local_attempt_id: string;
  mission_id: string;
  submitted_code: string;
  diagnostics: string[];
  stars_earned: number;
  duration_ms: number;
  hints_used: number;
  created_at: string;
}

export function sanitizeMissionAttempt(raw: unknown): MissionAttempt | null {
  const parsed = missionAttemptSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    createdAt:
      normalizeIsoTimestamp(parsed.data.createdAt) ?? new Date(0).toISOString(),
  };
}

export function toMissionAttemptRow(
  userId: string,
  attempt: MissionAttempt,
): MissionAttemptRow {
  return {
    user_id: userId,
    local_attempt_id: attempt.localAttemptId,
    mission_id: attempt.missionId,
    submitted_code: attempt.submittedCode,
    diagnostics: attempt.diagnosticCodes,
    stars_earned: attempt.starsEarned,
    duration_ms: attempt.durationMs,
    hints_used: attempt.hintsUsed,
    created_at: attempt.createdAt,
  };
}

export function fromMissionAttemptRow(
  row: Partial<MissionAttemptRow>,
): MissionAttempt | null {
  return sanitizeMissionAttempt({
    localAttemptId: row.local_attempt_id,
    missionId: row.mission_id,
    submittedCode: row.submitted_code ?? "",
    diagnosticCodes: Array.isArray(row.diagnostics) ? row.diagnostics : [],
    starsEarned: Math.min(3, Math.max(0, Number(row.stars_earned ?? 0))),
    durationMs: Math.max(0, Math.round(Number(row.duration_ms ?? 0))),
    hintsUsed: Math.max(0, Math.round(Number(row.hints_used ?? 0))),
    createdAt: row.created_at ?? new Date(0).toISOString(),
  });
}
