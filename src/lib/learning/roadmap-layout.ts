/**
 * Pure roadmap geometry helpers for the continuous winding learning path.
 * Uses pure left/top percentages (no CSS transforms) so overlays stay viewport-anchored.
 */
export interface RoadmapNodePoint {
  xPct: number;
  yPx: number;
}

const X_PATTERN_PCT = [50, 34, 24, 36, 52, 68, 76, 64] as const;

export const ROADMAP_NODE_SPACING_PX = 112;
export const ROADMAP_TOP_PADDING_PX = 48;
export const ROADMAP_BOTTOM_PADDING_PX = 56;

export function getNodePosition(index: number): RoadmapNodePoint {
  const safeIdx = Math.max(0, Math.floor(index));
  const xPct = X_PATTERN_PCT[safeIdx % X_PATTERN_PCT.length];
  const yPx = ROADMAP_TOP_PADDING_PX + safeIdx * ROADMAP_NODE_SPACING_PX;
  return { xPct, yPx };
}

export function getRoadmapCanvasHeight(nodeCount: number): number {
  if (nodeCount <= 0) return 160;
  return (
    ROADMAP_TOP_PADDING_PX +
    (nodeCount - 1) * ROADMAP_NODE_SPACING_PX +
    ROADMAP_BOTTOM_PADDING_PX
  );
}

/**
 * Generates smooth cubic Bezier SVG path segments connecting consecutive nodes
 * inside a normalized 100-unit wide viewBox with pixel Y coordinates.
 */
export function buildWindingBezierPath(points: readonly RoadmapNodePoint[]): string {
  if (points.length < 2) return "";
  const segments: string[] = [`M ${points[0].xPct} ${points[0].yPx}`];
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const midY = (prev.yPx + curr.yPx) / 2;
    segments.push(
      `C ${prev.xPct} ${midY.toFixed(1)}, ${curr.xPct} ${midY.toFixed(1)}, ${curr.xPct} ${curr.yPx.toFixed(1)}`,
    );
  }
  return segments.join(" ");
}
