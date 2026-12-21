import { describe, expect, it } from "vitest";
import {
  applyKeyboardStep,
  clampPosition,
  getBottomRightPosition,
  isExplicitNoDrag,
  isNonDragControl,
  readStoredPosition,
  shouldStartDrag,
  writeStoredPosition,
} from "../draggable-position";

describe("draggable-position helpers", () => {
  it("clamps coordinates inside viewport safe insets", () => {
    expect(
      clampPosition({ x: -50, y: 10 }, { width: 320, height: 240 }, { width: 1000, height: 700 }, {
        top: 64,
        right: 16,
        bottom: 16,
        left: 16,
      }),
    ).toEqual({ x: 16, y: 64 });

    expect(
      clampPosition({ x: 9999, y: 9999 }, { width: 320, height: 240 }, { width: 1000, height: 700 }, {
        top: 64,
        right: 16,
        bottom: 16,
        left: 16,
      }),
    ).toEqual({ x: 664, y: 444 });
  });

  it("computes bottom-right default anchor cleanly", () => {
    expect(
      getBottomRightPosition({ width: 356, height: 300 }, { width: 1440, height: 900 }),
    ).toEqual({ x: 1068, y: 584 });
  });

  it("enforces drag threshold and keyboard steps", () => {
    expect(shouldStartDrag(2, 2)).toBe(false);
    expect(shouldStartDrag(4, 0)).toBe(true);

    const moved = applyKeyboardStep(
      { x: 100, y: 100 },
      "ArrowRight",
      true,
      { width: 200, height: 200 },
      { width: 1000, height: 800 },
    );
    expect(moved).toEqual({ action: "move", pos: { x: 148, y: 100 } });

    const home = applyKeyboardStep(
      { x: 100, y: 100 },
      "Home",
      false,
      { width: 200, height: 200 },
      { width: 1000, height: 800 },
    );
    expect(home.action).toBe("reanchor");
  });

  it("identifies non-drag targets via duck-typed closest()", () => {
    const btn = { closest: (sel: string) => (sel.includes("button") ? {} : null) };
    const handle = { closest: (sel: string) => (sel.includes("data-drag-handle") ? {} : null) };
    const explicit = { closest: (sel: string) => (sel.includes("data-no-drag") ? {} : null) };
    expect(isNonDragControl(btn)).toBe(true);
    expect(isNonDragControl(handle)).toBe(false);
    expect(isExplicitNoDrag(explicit)).toBe(true);
    expect(isExplicitNoDrag(btn)).toBe(false);
  });

  it("reads and writes session positions safely", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
    writeStoredPosition(storage, "k", { x: 12.4, y: 88.9 });
    expect(readStoredPosition(storage, "k")).toEqual({ x: 12, y: 89 });
    writeStoredPosition(storage, "k", null);
    expect(readStoredPosition(storage, "k")).toBeNull();
  });
});
