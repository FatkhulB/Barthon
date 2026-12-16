export type RadarAxis =
  | "corePython"
  | "dataCleaning"
  | "pandasAnalytics"
  | "architecturePerformance"
  | "speedShortcuts"
  | "automationEtl";

export const RADAR_AXES: readonly RadarAxis[] = [
  "corePython",
  "dataCleaning",
  "pandasAnalytics",
  "architecturePerformance",
  "speedShortcuts",
  "automationEtl",
] as const;

export const TIER_WEIGHTS: Record<0 | 1 | 2 | 3 | 4 | 5, number> = {
  0: 0.4,
  1: 0.6,
  2: 0.8,
  3: 1.0,
  4: 1.2,
  5: 1.4,
};

export interface SkillRadarMissionInput {
  id: string;
  tier: 0 | 1 | 2 | 3 | 4 | 5;
  skillWeights: Partial<Record<RadarAxis, number>>;
}

export interface SkillRadarProgressEntry {
  bestStars: 0 | 1 | 2 | 3;
  lastAttemptAt?: string;
}

export interface ComputeSkillRadarInput {
  missions: SkillRadarMissionInput[];
  progressByMission: Record<string, SkillRadarProgressEntry>;
  bonusScores?: Partial<Record<RadarAxis, number>>;
  now?: Date;
}

export type LearnerTitle =
  | "Script Rookie"
  | "Loop Runner"
  | "Pythonic Crafter"
  | "DataFrame Pro"
  | "Pipeline Alchemist"
  | "Barthon Architect";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RETENTION_FULL_DAYS = 14;
const RETENTION_FLOOR_DAYS = 45;
const RETENTION_FLOOR = 0.85;
const MAX_LEVEL = 99;

/**
 * Computes retention decay factor in `[0.85, 1.0]` based on elapsed days since `lastAttemptAt`.
 */
export function retentionFactor(
  lastAttemptAt: string | Date | undefined,
  now: Date,
): number {
  if (!lastAttemptAt) return 1.0;
  const attemptMs =
    lastAttemptAt instanceof Date
      ? lastAttemptAt.getTime()
      : new Date(lastAttemptAt).getTime();
  if (!Number.isFinite(attemptMs)) return 1.0;

  const days = Math.max(0, (now.getTime() - attemptMs) / MS_PER_DAY);
  if (days <= RETENTION_FULL_DAYS) return 1.0;
  if (days >= RETENTION_FLOOR_DAYS) return RETENTION_FLOOR;
  const ratio =
    (days - RETENTION_FULL_DAYS) / (RETENTION_FLOOR_DAYS - RETENTION_FULL_DAYS);
  return 1.0 - ratio * (1.0 - RETENTION_FLOOR);
}

/**
 * Pure 6-axis Skill Radar score calculator (`0..100`) weighted by mission tier and retention decay.
 */
export function computeSkillRadar(
  input: ComputeSkillRadarInput,
): Record<RadarAxis, number> {
  const result: Record<RadarAxis, number> = {
    corePython: 0,
    dataCleaning: 0,
    pandasAnalytics: 0,
    architecturePerformance: 0,
    speedShortcuts: 0,
    automationEtl: 0,
  };

  for (const axis of RADAR_AXES) {
    let numerator = 0;
    let denominator = 0;

    for (const mission of input.missions) {
      const weight = mission.skillWeights[axis];
      if (!weight || weight <= 0) continue;
      const tierWeight = TIER_WEIGHTS[mission.tier];
      denominator += weight * tierWeight;

      const prog = input.progressByMission[mission.id];
      if (prog && prog.bestStars > 0) {
        const retention = input.now
          ? retentionFactor(prog.lastAttemptAt, input.now)
          : 1.0;
        numerator += weight * tierWeight * (prog.bestStars / 3) * retention;
      }
    }

    const base = denominator > 0 ? (numerator / denominator) * 100 : 0;
    const bonus = input.bonusScores?.[axis] ?? 0;
    result[axis] = Math.max(0, Math.min(100, Math.round(Math.max(base, bonus))));
  }

  return result;
}

/**
 * XP threshold curve: `round(100 * n^1.5)` (`0` when `n <= 0`).
 */
export function xpForLevel(n: number): number {
  if (n <= 0 || !Number.isFinite(n)) return 0;
  return Math.round(100 * Math.pow(n, 1.5));
}

/**
 * Derives current level (`1..99`) from cumulative XP.
 */
export function levelForXp(xp: number): number {
  const safeXp = Math.max(0, xp);
  let level = 1;
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= safeXp) {
    level++;
  }
  return level;
}

/**
 * Maps numeric level (`1..99`) to its Barthon rank title.
 */
export function titleForLevel(level: number): LearnerTitle {
  if (level >= 30) return "Barthon Architect";
  if (level >= 20) return "Pipeline Alchemist";
  if (level >= 15) return "DataFrame Pro";
  if (level >= 10) return "Pythonic Crafter";
  if (level >= 5) return "Loop Runner";
  return "Script Rookie";
}

/**
 * Computes full level breakdown from total XP.
 */
export function computeLevelInfo(xpTotal: number): {
  level: number;
  title: LearnerTitle;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, xpTotal);
  const level = levelForXp(safeXp);
  const currentFloor = level <= 1 ? 0 : xpForLevel(level);
  const nextFloor = xpForLevel(level + 1);
  const span = Math.max(1, nextFloor - currentFloor);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((safeXp - currentFloor) / span) * 100)),
  );

  return {
    level,
    title: titleForLevel(level),
    currentLevelXp: safeXp - currentFloor,
    nextLevelXp: span,
    progressPct,
  };
}
