import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const drillItemSchema = z.object({
  conceptKey: z.string().min(1),
  stability: z.number().min(0),
  intervalDays: z.number().int().min(1),
  nextReviewAt: z.string(),
  lastQuality: z.enum(["fast_correct", "slow_correct", "wrong"]),
  reviewCount: z.number().int().min(0),
});

export type DrillItem = z.infer<typeof drillItemSchema>;

export interface DrillItemRow {
  user_id: string;
  concept_key: string;
  stability: number;
  interval_days: number;
  next_review_at: string;
  last_quality: string;
  review_count: number;
}

export function sanitizeDrillItem(raw: unknown): DrillItem | null {
  const parsed = drillItemSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    nextReviewAt:
      normalizeIsoTimestamp(parsed.data.nextReviewAt) ?? new Date(0).toISOString(),
  };
}

export function toDrillItemRow(userId: string, item: DrillItem): DrillItemRow {
  return {
    user_id: userId,
    concept_key: item.conceptKey,
    stability: item.stability,
    interval_days: item.intervalDays,
    next_review_at: item.nextReviewAt,
    last_quality: item.lastQuality,
    review_count: item.reviewCount,
  };
}

export function fromDrillItemRow(row: Partial<DrillItemRow>): DrillItem | null {
  return sanitizeDrillItem({
    conceptKey: row.concept_key,
    stability: Number(row.stability ?? 1),
    intervalDays: Math.max(1, Math.round(Number(row.interval_days ?? 1))),
    nextReviewAt: row.next_review_at ?? new Date(0).toISOString(),
    lastQuality: row.last_quality ?? "slow_correct",
    reviewCount: Math.max(0, Math.round(Number(row.review_count ?? 0))),
  });
}
