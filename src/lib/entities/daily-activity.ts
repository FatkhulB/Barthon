import { z } from "zod";

export const dailyActivitySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  xpEarned: z.number().int().min(0),
  sessionsCount: z.number().int().min(0),
});

export type DailyActivity = z.infer<typeof dailyActivitySchema>;

export interface DailyActivityRow {
  user_id: string;
  date_key: string;
  xp_earned: number;
  sessions_count: number;
}

export function sanitizeDailyActivity(raw: unknown): DailyActivity | null {
  const parsed = dailyActivitySchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function toDailyActivityRow(
  userId: string,
  day: DailyActivity,
): DailyActivityRow {
  return {
    user_id: userId,
    date_key: day.dateKey,
    xp_earned: day.xpEarned,
    sessions_count: day.sessionsCount,
  };
}

export function fromDailyActivityRow(
  row: Partial<DailyActivityRow>,
): DailyActivity | null {
  return sanitizeDailyActivity({
    dateKey: row.date_key,
    xpEarned: Math.max(0, Math.round(Number(row.xp_earned ?? 0))),
    sessionsCount: Math.max(0, Math.round(Number(row.sessions_count ?? 0))),
  });
}
