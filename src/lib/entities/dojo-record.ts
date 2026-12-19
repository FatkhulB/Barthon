import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const dojoRecordSchema = z.object({
  arenaSlug: z.string().min(1),
  bestScore: z.number().int().min(0),
  bestCombo: z.number().int().min(0),
  bestTimeMs: z.number().int().min(0),
  accuracyPct: z.number().int().min(0).max(100),
  updatedAt: z.string(),
});

export type DojoRecord = z.infer<typeof dojoRecordSchema>;

export interface DojoRecordRow {
  user_id: string;
  arena_slug: string;
  best_score: number;
  best_combo: number;
  best_time_ms: number;
  accuracy_pct: number;
  updated_at: string;
}

export function sanitizeDojoRecord(raw: unknown): DojoRecord | null {
  const parsed = dojoRecordSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    updatedAt:
      normalizeIsoTimestamp(parsed.data.updatedAt) ?? new Date(0).toISOString(),
  };
}

export function toDojoRecordRow(userId: string, rec: DojoRecord): DojoRecordRow {
  return {
    user_id: userId,
    arena_slug: rec.arenaSlug,
    best_score: rec.bestScore,
    best_combo: rec.bestCombo,
    best_time_ms: rec.bestTimeMs,
    accuracy_pct: rec.accuracyPct,
    updated_at: rec.updatedAt,
  };
}

export function fromDojoRecordRow(row: Partial<DojoRecordRow>): DojoRecord | null {
  return sanitizeDojoRecord({
    arenaSlug: row.arena_slug,
    bestScore: Math.max(0, Math.round(Number(row.best_score ?? 0))),
    bestCombo: Math.max(0, Math.round(Number(row.best_combo ?? 0))),
    bestTimeMs: Math.max(0, Math.round(Number(row.best_time_ms ?? 0))),
    accuracyPct: Math.min(100, Math.max(0, Math.round(Number(row.accuracy_pct ?? 0)))),
    updatedAt: row.updated_at ?? new Date(0).toISOString(),
  });
}
