import { matchKeyCombo, normalizeCombo } from "./keymap";

export { matchKeyCombo, normalizeCombo };

export interface DojoScoreInput {
  correct: boolean;
  combo: number;
  elapsedMs: number;
  targetTimeMs: number;
}

export interface DojoScoreResult {
  points: number;
  nextCombo: number;
  speedBonus: number;
  multiplier: number;
}

export function computeDojoScore(input: DojoScoreInput): DojoScoreResult {
  if (!input.correct) {
    return { points: 0, nextCombo: 0, speedBonus: 0, multiplier: 1 };
  }
  const base = 100;
  const nextCombo = Math.max(1, input.combo);
  const multiplier = Math.min(3, 1 + Math.floor((nextCombo - 1) / 3) * 0.5);
  const speedRatio =
    input.targetTimeMs > 0
      ? Math.max(0, 1 - input.elapsedMs / input.targetTimeMs)
      : 0;
  const speedBonus = Math.round(speedRatio * 50);
  const points = Math.round((base + speedBonus) * multiplier);
  return { points, nextCombo, speedBonus, multiplier };
}
