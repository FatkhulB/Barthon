import { describe, expect, it } from "vitest";
import { computeDojoScore, matchKeyCombo, normalizeCombo } from "../scoring";

describe("dojo scoring & keymap", () => {
  it("normalizes and matches Win/macOS shortcut combos regardless of modifier order", () => {
    expect(normalizeCombo(["Shift", "Ctrl", "E"])).toBe("ctrl+shift+e");
    expect(matchKeyCombo(["Ctrl", "Shift", "e"], ["shift", "ctrl", "E"])).toBe(true);
    expect(matchKeyCombo(["Meta", "Enter"], ["Ctrl", "Enter"])).toBe(false);
  });

  it("rewards combos and speed bonuses deterministically", () => {
    const slow = computeDojoScore({ correct: true, combo: 1, elapsedMs: 6000, targetTimeMs: 4000 });
    const fast = computeDojoScore({ correct: true, combo: 5, elapsedMs: 1200, targetTimeMs: 4000 });
    const miss = computeDojoScore({ correct: false, combo: 5, elapsedMs: 1000, targetTimeMs: 4000 });

    expect(slow.nextCombo).toBe(1);
    expect(fast.points).toBeGreaterThan(slow.points);
    expect(fast.nextCombo).toBe(5);
    expect(miss.points).toBe(0);
    expect(miss.nextCombo).toBe(0);
  });
});
