export type FsrsQuality = "fast_correct" | "slow_correct" | "wrong";

export interface ScheduleFsrsInput {
  intervalDays: number;
  stability: number;
  quality: FsrsQuality;
}

export interface ScheduleFsrsOutput {
  intervalDays: number;
  stability: number;
  nextReviewAt: (now: Date) => Date;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Pure FSRS-Lite review scheduler:
 * - `fast_correct`: interval x 2.5, stability x 1.3
 * - `slow_correct`: interval x 1.5, stability x 1.1
 * - `wrong`: interval resets to 1 day, stability x 0.5 (floor 1)
 */
export function scheduleFsrsReview(
  input: ScheduleFsrsInput,
): ScheduleFsrsOutput {
  const prevInterval = Math.max(1, input.intervalDays);
  const prevStability = Math.max(1, input.stability);

  let nextInterval: number;
  let nextStability: number;

  if (input.quality === "fast_correct") {
    nextInterval = Math.max(2, Math.round(prevInterval * 2.5));
    nextStability = Math.round(prevStability * 1.3 * 100) / 100;
  } else if (input.quality === "slow_correct") {
    nextInterval = Math.max(1, Math.round(prevInterval * 1.5));
    nextStability = Math.round(prevStability * 1.1 * 100) / 100;
  } else {
    nextInterval = 1;
    nextStability = Math.max(1, Math.round(prevStability * 0.5 * 100) / 100);
  }

  return {
    intervalDays: nextInterval,
    stability: nextStability,
    nextReviewAt: (now: Date) =>
      new Date(now.getTime() + nextInterval * MS_PER_DAY),
  };
}

/**
 * Pure helper checking whether an item scheduled for `nextReviewAt` is due at `now`.
 */
export function isFsrsDue(nextReviewAt: string | Date, now: Date): boolean {
  const targetMs =
    nextReviewAt instanceof Date
      ? nextReviewAt.getTime()
      : new Date(nextReviewAt).getTime();
  return targetMs <= now.getTime();
}
