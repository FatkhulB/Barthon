export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds {
  width: number;
  height: number;
}

export interface SafeInsets {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface KeyboardStepOptions {
  step?: number;
  largeStep?: number;
}

export type KeyboardStepResult =
  | { action: "move"; pos: Point }
  | { action: "reanchor"; pos: Point }
  | { action: "none"; pos: Point };

export const TUTORIAL_POPUP_POS_STORAGE_KEY = "barthon-tutorial-popup-pos";
export const TUTORIAL_PILL_POS_STORAGE_KEY = "barthon-tutorial-pill-pos";

export const DRAG_THRESHOLD_PX = 4;
export const KEYBOARD_STEP_PX = 16;
export const KEYBOARD_STEP_LARGE_PX = 48;

export const STUDIO_SAFE_INSETS: Required<SafeInsets> = {
  top: 64,
  right: 16,
  bottom: 16,
  left: 16,
};

function toFiniteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clampPosition(
  pos: Point,
  size: Size,
  bounds: Bounds,
  safeInsets: SafeInsets = {},
): Point {
  const insetTop = Math.max(0, toFiniteNumber(safeInsets.top ?? 0, 0));
  const insetRight = Math.max(0, toFiniteNumber(safeInsets.right ?? 0, 0));
  const insetBottom = Math.max(0, toFiniteNumber(safeInsets.bottom ?? 0, 0));
  const insetLeft = Math.max(0, toFiniteNumber(safeInsets.left ?? 0, 0));

  const boundW = Math.max(0, toFiniteNumber(bounds.width, 0));
  const boundH = Math.max(0, toFiniteNumber(bounds.height, 0));
  const elemW = Math.max(0, toFiniteNumber(size.width, 0));
  const elemH = Math.max(0, toFiniteNumber(size.height, 0));

  const minX = insetLeft;
  const minY = insetTop;
  const maxX = Math.max(minX, boundW - insetRight - elemW);
  const maxY = Math.max(minY, boundH - insetBottom - elemH);

  const rawX = toFiniteNumber(pos.x, minX);
  const rawY = toFiniteNumber(pos.y, minY);

  return {
    x: Math.round(Math.min(maxX, Math.max(minX, rawX))),
    y: Math.round(Math.min(maxY, Math.max(minY, rawY))),
  };
}

export function getBottomRightPosition(
  size: Size,
  bounds: Bounds,
  safeInsets: SafeInsets = STUDIO_SAFE_INSETS,
): Point {
  const insetRight = Math.max(0, toFiniteNumber(safeInsets.right ?? 16, 16));
  const insetBottom = Math.max(0, toFiniteNumber(safeInsets.bottom ?? 16, 16));
  return clampPosition(
    {
      x: bounds.width - insetRight - size.width,
      y: bounds.height - insetBottom - size.height,
    },
    size,
    bounds,
    safeInsets,
  );
}

export function shouldStartDrag(
  dx: number,
  dy: number,
  threshold: number = DRAG_THRESHOLD_PX,
): boolean {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
  const safeThreshold = Math.max(0, toFiniteNumber(threshold, DRAG_THRESHOLD_PX));
  return Math.hypot(dx, dy) >= safeThreshold;
}

function hasClosest(
  target: unknown,
): target is { closest: (selector: string) => unknown } {
  if (!target || typeof target !== "object") return false;
  if (typeof Element !== "undefined" && target instanceof Element) {
    return true;
  }
  return typeof (target as { closest?: unknown }).closest === "function";
}

export function isNonDragControl(target: EventTarget | null | unknown): boolean {
  if (!hasClosest(target)) return false;
  if (target.closest("[data-drag-handle='true']")) return false;
  return Boolean(target.closest("button, a, input, textarea, select, [data-no-drag='true']"));
}

export function isExplicitNoDrag(target: EventTarget | null | unknown): boolean {
  if (!hasClosest(target)) return false;
  return Boolean(target.closest("[data-no-drag='true']"));
}

export function applyKeyboardStep(
  pos: Point,
  key: string,
  shiftKey: boolean,
  size: Size,
  bounds: Bounds,
  safeInsets: SafeInsets = {},
  options: KeyboardStepOptions = {},
): KeyboardStepResult {
  const step = Math.max(1, toFiniteNumber(options.step ?? KEYBOARD_STEP_PX, KEYBOARD_STEP_PX));
  const largeStep = Math.max(
    step,
    toFiniteNumber(options.largeStep ?? KEYBOARD_STEP_LARGE_PX, KEYBOARD_STEP_LARGE_PX),
  );
  const delta = shiftKey ? largeStep : step;

  switch (key) {
    case "ArrowLeft":
      return { action: "move", pos: clampPosition({ x: pos.x - delta, y: pos.y }, size, bounds, safeInsets) };
    case "ArrowRight":
      return { action: "move", pos: clampPosition({ x: pos.x + delta, y: pos.y }, size, bounds, safeInsets) };
    case "ArrowUp":
      return { action: "move", pos: clampPosition({ x: pos.x, y: pos.y - delta }, size, bounds, safeInsets) };
    case "ArrowDown":
      return { action: "move", pos: clampPosition({ x: pos.x, y: pos.y + delta }, size, bounds, safeInsets) };
    case "Home":
      return { action: "reanchor", pos };
    default:
      return { action: "none", pos };
  }
}

export function readStoredPosition(
  storage: Pick<Storage, "getItem"> | null | undefined,
  key: string,
): Point | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      parsed &&
      typeof parsed === "object" &&
      "x" in parsed &&
      "y" in parsed &&
      typeof (parsed as Point).x === "number" &&
      typeof (parsed as Point).y === "number" &&
      Number.isFinite((parsed as Point).x) &&
      Number.isFinite((parsed as Point).y)
    ) {
      return { x: Math.round((parsed as Point).x), y: Math.round((parsed as Point).y) };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStoredPosition(
  storage: Pick<Storage, "setItem" | "removeItem"> | null | undefined,
  key: string,
  pos: Point | null,
): void {
  if (!storage) return;
  try {
    if (pos === null) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, JSON.stringify({ x: Math.round(pos.x), y: Math.round(pos.y) }));
    }
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}
