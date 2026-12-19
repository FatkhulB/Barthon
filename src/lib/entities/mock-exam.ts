import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const mockExamSessionSchema = z.object({
  localExamId: z.string().min(1).max(128),
  seed: z.string().min(1).max(64),
  scorePct: z.number().int().min(0).max(100),
  starsBreakdown: z.record(z.number().int().min(0).max(3)),
  radarSnapshot: z.record(z.number().min(0).max(100)),
  completedAt: z.string(),
});

export type MockExamSession = z.infer<typeof mockExamSessionSchema>;

export interface MockExamSessionRow {
  user_id: string;
  local_exam_id: string;
  seed: string;
  score_pct: number;
  stars_breakdown: Record<string, number>;
  radar_snapshot: Record<string, number>;
  completed_at: string;
}

export function sanitizeMockExamSession(raw: unknown): MockExamSession | null {
  const parsed = mockExamSessionSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    completedAt:
      normalizeIsoTimestamp(parsed.data.completedAt) ?? new Date(0).toISOString(),
  };
}

export function toMockExamSessionRow(
  userId: string,
  session: MockExamSession,
): MockExamSessionRow {
  return {
    user_id: userId,
    local_exam_id: session.localExamId,
    seed: session.seed,
    score_pct: session.scorePct,
    stars_breakdown: session.starsBreakdown,
    radar_snapshot: session.radarSnapshot,
    completed_at: session.completedAt,
  };
}

export function fromMockExamSessionRow(
  row: Partial<MockExamSessionRow> & { id?: string },
): MockExamSession | null {
  return sanitizeMockExamSession({
    localExamId:
      typeof row.local_exam_id === "string" && row.local_exam_id.trim()
        ? row.local_exam_id
        : row.id
          ? `exam-${String(row.id)}`
          : undefined,
    seed: row.seed,
    scorePct: Math.min(100, Math.max(0, Math.round(Number(row.score_pct ?? 0)))),
    starsBreakdown:
      row.stars_breakdown && typeof row.stars_breakdown === "object"
        ? row.stars_breakdown
        : {},
    radarSnapshot:
      row.radar_snapshot && typeof row.radar_snapshot === "object"
        ? row.radar_snapshot
        : {},
    completedAt: row.completed_at ?? new Date(0).toISOString(),
  });
}
