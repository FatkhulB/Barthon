import { describe, expect, it } from "vitest";
import {
  formatChapterBadge,
  formatChapterBanner,
  formatChapterNumber,
  formatMissionLabel,
  isFocusedRoute,
  stripLegacyTierPrefix,
} from "../chapter-labels";
import {
  buildWindingBezierPath,
  getNodePosition,
  getRoadmapCanvasHeight,
} from "../roadmap-layout";
import { computeLessonPosition } from "../lesson-position";

describe("learning helpers (pure, zero @/data imports)", () => {
  it("formats 1-indexed chapter labels and strips legacy Tier prefixes", () => {
    expect(formatChapterNumber(0)).toBe(1);
    expect(formatChapterNumber(5)).toBe(6);
    expect(formatChapterBadge(0)).toBe("Bab 1");
    expect(formatChapterBanner(3)).toBe("BAB 4");
    expect(stripLegacyTierPrefix("Tier 0 — Python Dari Nol Mutlak")).toBe(
      "Python Dari Nol Mutlak",
    );
    expect(formatMissionLabel(1, 3)).toBe("Bab 2 · Misi 3");
  });

  it("detects focused routes accurately", () => {
    expect(isFocusedRoute("/learn/0/t0-01-variabel-aritmetika")).toBe(true);
    expect(isFocusedRoute("/capstone/sales")).toBe(true);
    expect(isFocusedRoute("/clinic/bug-1")).toBe(true);
    expect(isFocusedRoute("/exam")).toBe(true);
    expect(isFocusedRoute("/learn")).toBe(false);
    expect(isFocusedRoute("/tracks")).toBe(false);
    expect(isFocusedRoute("/labs")).toBe(false);
    expect(isFocusedRoute("/dashboard")).toBe(false);
  });

  it("builds deterministic winding roadmap positions and SVG path", () => {
    const p0 = getNodePosition(0);
    const p1 = getNodePosition(1);
    expect(p0.xPct).toBe(50);
    expect(p1.yPx).toBeGreaterThan(p0.yPx);
    expect(getRoadmapCanvasHeight(0)).toBe(160);
    expect(getRoadmapCanvasHeight(4)).toBeGreaterThan(300);
    const path = buildWindingBezierPath([p0, p1]);
    expect(path).toContain("M 50");
    expect(path).toContain("C ");
  });

  it("computes lesson position and prev/next neighbors", () => {
    const list = [
      { id: "m1", tier: 0, slug: "a", title: "A" },
      { id: "m2", tier: 0, slug: "b", title: "B" },
      { id: "m3", tier: 1, slug: "c", title: "C" },
    ];
    const mid = computeLessonPosition(list, "m2");
    expect(mid).toMatchObject({
      chapterNumber: 1,
      missionNumberInChapter: 2,
      chapterMissionCount: 2,
      prevHref: "/learn/0/a",
      nextHref: "/learn/1/c",
    });
    expect(computeLessonPosition(list, "missing")).toBeNull();
  });
});
