/**
 * Pure 1-indexed chapter label helpers ("Bab 1"–"Bab 6") with zero `@/data` imports.
 */
export function formatChapterNumber(tier: number): number {
  return Math.max(1, Math.floor(tier) + 1);
}

export function formatChapterBadge(tier: number): string {
  return `Bab ${formatChapterNumber(tier)}`;
}

export function formatChapterBanner(tier: number): string {
  return `BAB ${formatChapterNumber(tier)}`;
}

/**
 * Strips legacy "Tier N — " or "Tier N - " prefixes at render time.
 */
export function stripLegacyTierPrefix(title: string): string {
  return title.replace(/^Tier\s+\d+\s*[—–-]\s*/i, "").trim();
}

export function formatMissionLabel(tier: number, orderInTier: number): string {
  return `Bab ${formatChapterNumber(tier)} · Misi ${Math.max(1, Math.floor(orderInTier))}`;
}

export interface ChapterJumpLink {
  tier: number;
  label: string;
  href: string;
}

export const CHAPTER_JUMP_LINKS: readonly ChapterJumpLink[] = [0, 1, 2, 3, 4, 5].map((tier) => ({
  tier,
  label: `Bab ${tier + 1}`,
  href: `/tracks#bab-${tier + 1}`,
}));

/**
 * Returns true for focused workspace routes that hide the mobile bottom tab bar
 * and collapse the top bar to a slim `h-11` chrome.
 */
export function isFocusedRoute(pathname: string): boolean {
  if (!pathname) return false;
  if (/^\/learn\/[^/]+\/[^/]+/.test(pathname)) return true;
  if (/^\/capstone\/[^/]+/.test(pathname)) return true;
  if (/^\/clinic\/[^/]+/.test(pathname)) return true;
  if (pathname === "/exam" || pathname.startsWith("/exam/")) return true;
  return false;
}
