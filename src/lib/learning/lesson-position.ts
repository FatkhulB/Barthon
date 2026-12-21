/**
 * Pure mission position & neighbor navigation helper (zero `@/data` imports).
 */
export interface LessonNavRef {
  id: string;
  tier: number;
  slug: string;
  title?: string;
}

export interface LessonPositionInfo {
  chapterNumber: number;
  missionNumberInChapter: number;
  chapterMissionCount: number;
  globalIndex: number;
  totalMissions: number;
  prevHref?: string;
  prevLabel?: string;
  nextHref?: string;
  nextLabel?: string;
}

export function computeLessonPosition(
  missions: readonly LessonNavRef[],
  missionId: string,
): LessonPositionInfo | null {
  const globalIndex = missions.findIndex((m) => m.id === missionId);
  if (globalIndex < 0) return null;

  const current = missions[globalIndex];
  const chapterMissions = missions.filter((m) => m.tier === current.tier);
  const idxInChapter = chapterMissions.findIndex((m) => m.id === missionId);
  const prev = globalIndex > 0 ? missions[globalIndex - 1] : undefined;
  const next = globalIndex < missions.length - 1 ? missions[globalIndex + 1] : undefined;

  return {
    chapterNumber: Math.max(1, current.tier + 1),
    missionNumberInChapter: Math.max(1, idxInChapter + 1),
    chapterMissionCount: chapterMissions.length,
    globalIndex,
    totalMissions: missions.length,
    prevHref: prev ? `/learn/${prev.tier}/${prev.slug}` : undefined,
    prevLabel: prev?.title ?? prev?.slug,
    nextHref: next ? `/learn/${next.tier}/${next.slug}` : undefined,
    nextLabel: next?.title ?? next?.slug,
  };
}
