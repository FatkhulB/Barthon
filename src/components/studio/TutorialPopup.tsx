"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  Minus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { MissionStepSpec } from "@/lib/catalog";
import {
  applyKeyboardStep,
  clampPosition,
  DRAG_THRESHOLD_PX,
  getBottomRightPosition,
  isExplicitNoDrag,
  isNonDragControl,
  readStoredPosition,
  shouldStartDrag,
  STUDIO_SAFE_INSETS,
  TUTORIAL_PILL_POS_STORAGE_KEY,
  TUTORIAL_POPUP_POS_STORAGE_KEY,
  writeStoredPosition,
  type Point,
} from "@/lib/ui/draggable-position";
import { BariMascot } from "@/components/mascot/BariMascot";
import { RichInlineText } from "@/components/ui/RichInlineText";
import { cn } from "@/lib/utils";

interface TutorialPopupProps {
  step: MissionStepSpec;
  completed: boolean;
  totalSteps: number;
  resolveCopy: (id: string, params?: Record<string, string | number | boolean>) => string;
  copyParams?: Record<string, string | number>;
  onInsertExample?: (code: string) => void;
}

const DEFAULT_POPUP_WIDTH = 336;
const DEFAULT_POPUP_MAX_HEIGHT = 440;

export function TutorialPopup({
  step,
  completed,
  totalSteps,
  resolveCopy,
  copyParams,
  onInsertExample,
}: TutorialPopupProps) {
  const [minimized, setMinimized] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [popupPos, setPopupPos] = useState<Point | null>(null);
  const [pillPos, setPillPos] = useState<Point | null>(null);
  const hasAutoMinimizedRef = useRef(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const pillDraggedRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    captured: boolean;
    target: "popup" | "pill";
    el: HTMLElement;
  } | null>(null);

  const getViewportBounds = () => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 720,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasAutoMinimizedRef.current && window.innerWidth < 768) {
      hasAutoMinimizedRef.current = true;
      setMinimized(true);
    }
    const storedPopup = readStoredPosition(window.sessionStorage, TUTORIAL_POPUP_POS_STORAGE_KEY);
    if (storedPopup) setPopupPos(storedPopup);
    const storedPill = readStoredPosition(window.sessionStorage, TUTORIAL_PILL_POS_STORAGE_KEY);
    if (storedPill) setPillPos(storedPill);
  }, []);

  const reanchor = useCallback(() => {
    setPopupPos(null);
    setPillPos(null);
    if (typeof window !== "undefined") {
      writeStoredPosition(window.sessionStorage, TUTORIAL_POPUP_POS_STORAGE_KEY, null);
      writeStoredPosition(window.sessionStorage, TUTORIAL_PILL_POS_STORAGE_KEY, null);
    }
  }, []);

  const startDrag = (
    e: React.PointerEvent<HTMLElement>,
    target: "popup" | "pill",
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (target === "popup" && isNonDragControl(e.target)) return;
    if (target === "pill" && isExplicitNoDrag(e.target)) return;

    if (target === "pill") pillDraggedRef.current = false;
    const el = target === "popup" ? cardRef.current : pillRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      captured: false,
      target,
      el,
    };
  };

  const handleMove = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== pointerId) return;
    const dx = clientX - drag.startX;
    const dy = clientY - drag.startY;
    if (!drag.captured && !shouldStartDrag(dx, dy, DRAG_THRESHOLD_PX)) return;
    if (!drag.captured) {
      drag.captured = true;
      if (drag.target === "pill") pillDraggedRef.current = true;
      try {
        drag.el.setPointerCapture(pointerId);
      } catch {
        // ignore synthetic capture failures
      }
    }
    const rect = drag.el.getBoundingClientRect();
    const clamped = clampPosition(
      { x: drag.originX + dx, y: drag.originY + dy },
      { width: rect.width, height: rect.height },
      getViewportBounds(),
      STUDIO_SAFE_INSETS,
    );
    if (drag.target === "popup") setPopupPos(clamped);
    else setPillPos(clamped);
  }, []);

  const handleEnd = useCallback((pointerId: number) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== pointerId) return;
    dragRef.current = null;
    if (drag.captured) {
      try {
        drag.el.releasePointerCapture(pointerId);
      } catch {
        // ignore
      }
      const rect = drag.el.getBoundingClientRect();
      const clamped = clampPosition(
        { x: rect.left, y: rect.top },
        { width: rect.width, height: rect.height },
        getViewportBounds(),
        STUDIO_SAFE_INSETS,
      );
      if (typeof window !== "undefined") {
        writeStoredPosition(
          window.sessionStorage,
          drag.target === "popup" ? TUTORIAL_POPUP_POS_STORAGE_KEY : TUTORIAL_PILL_POS_STORAGE_KEY,
          clamped,
        );
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onWinMove = (e: PointerEvent) => handleMove(e.clientX, e.clientY, e.pointerId);
    const onWinUp = (e: PointerEvent) => handleEnd(e.pointerId);
    window.addEventListener("pointermove", onWinMove);
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinUp);
    return () => {
      window.removeEventListener("pointermove", onWinMove);
      window.removeEventListener("pointerup", onWinUp);
      window.removeEventListener("pointercancel", onWinUp);
    };
  }, [handleMove, handleEnd]);

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) =>
    handleMove(e.clientX, e.clientY, e.pointerId);

  const endDrag = (e: React.PointerEvent<HTMLElement>) => handleEnd(e.pointerId);

  const onHandleKeyDown = (e: React.KeyboardEvent<HTMLElement>, target: "popup" | "pill") => {
    if (target === "pill") pillDraggedRef.current = false;
    const el = target === "popup" ? cardRef.current : pillRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const bounds = getViewportBounds();
    const current =
      (target === "popup" ? popupPos : pillPos) ??
      getBottomRightPosition({ width: rect.width, height: rect.height }, bounds, STUDIO_SAFE_INSETS);
    const result = applyKeyboardStep(
      current,
      e.key,
      e.shiftKey,
      { width: rect.width, height: rect.height },
      bounds,
      STUDIO_SAFE_INSETS,
    );
    if (result.action === "none") return;
    e.preventDefault();
    if (result.action === "reanchor") {
      reanchor();
      return;
    }
    if (target === "popup") {
      setPopupPos(result.pos);
      if (typeof window !== "undefined") {
        writeStoredPosition(window.sessionStorage, TUTORIAL_POPUP_POS_STORAGE_KEY, result.pos);
      }
    } else {
      setPillPos(result.pos);
      if (typeof window !== "undefined") {
        writeStoredPosition(window.sessionStorage, TUTORIAL_PILL_POS_STORAGE_KEY, result.pos);
      }
    }
  };

  if (minimized) {
    return (
      <div
        ref={pillRef}
        onPointerDown={(e) => startDrag(e, "pill")}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={
          pillPos
            ? { left: `${pillPos.x}px`, top: `${pillPos.y}px` }
            : undefined
        }
        className={cn(
          "fixed z-40 isolate flex items-center gap-1 rounded-full border border-transparent bg-[var(--color-card)] p-1 pr-2 shadow-[0_0_0_1px_var(--color-primary),0_12px_28px_rgba(15,23,42,0.22)]",
          !pillPos && "bottom-[84px] right-3 md:bottom-4 md:right-4",
        )}
      >
        <button
          type="button"
          onClick={() => {
            if (pillDraggedRef.current) {
              pillDraggedRef.current = false;
              return;
            }
            setMinimized(false);
          }}
          aria-label={`Buka panduan langkah ${step.stepNumber} dari ${totalSteps}`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full pl-1 pr-2 text-xs font-bold text-[var(--color-foreground)]"
        >
          <BariMascot mood={completed ? "cheering" : "thinking"} size="sm" />
          <span className="tabular-cell">
            Bari · {step.stepNumber}/{totalSteps}
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      ref={cardRef}
      aria-label="Panduan tutorial Bari"
      style={{
        width: `min(calc(100vw - 24px), ${DEFAULT_POPUP_WIDTH}px)`,
        maxHeight: `${DEFAULT_POPUP_MAX_HEIGHT}px`,
        ...(popupPos ? { left: `${popupPos.x}px`, top: `${popupPos.y}px` } : {}),
      }}
      className={cn(
        "fixed z-40 isolate flex flex-col overflow-hidden rounded-2xl border border-transparent bg-[var(--color-card)] shadow-[0_0_0_1px_var(--color-border),0_18px_40px_rgba(15,23,42,0.24)]",
        !popupPos && "bottom-4 right-4",
      )}
    >
      {/* Solid tinted drag handle inside opaque card */}
      <div
        role="button"
        tabIndex={0}
        data-drag-handle="true"
        aria-label="Geser kartu tutorial (gunakan tombol panah, Shift+panah untuk langkah besar, Home untuk reset posisi)"
        onPointerDown={(e) => startDrag(e, "popup")}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(e) => onHandleKeyDown(e, "popup")}
        className="flex shrink-0 touch-none cursor-grab items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-header-surface)] px-3 py-2 select-none active:cursor-grabbing"
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripHorizontal className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <span className="tabular-cell inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/12 px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Langkah {step.stepNumber}/{totalSteps}
          </span>
          {completed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-success)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Selesai
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-no-drag="true"
            onClick={reanchor}
            aria-label="Kembalikan posisi tutorial ke sudut awal"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-no-drag="true"
            onClick={() => setMinimized(true)}
            aria-label="Sembunyikan sementara panduan tutorial"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable opaque body */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-[var(--color-card)] p-3.5">
        <div className="flex items-start gap-2.5">
          <BariMascot mood={completed ? "cheering" : "thinking"} size="sm" className="shrink-0" />
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="text-sm font-bold leading-snug text-[var(--color-foreground)]">
              <RichInlineText text={resolveCopy(step.actionHeadlineId, copyParams)} />
            </h4>
            <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
              <RichInlineText text={resolveCopy(step.whyOperationId, copyParams)} />
            </p>
          </div>
        </div>

        {step.logicDisplay && (
          <div className="tabular-cell rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)]">
            {step.logicDisplay}
          </div>
        )}

        {onInsertExample && step.expectedCode && (
          <button
            type="button"
            data-no-drag="true"
            onClick={() => onInsertExample(step.expectedCode)}
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 text-xs font-bold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)]"
          >
            Sisipkan contoh kode
          </button>
        )}

        {/* Collapsible details section */}
        <div className="border-t border-[var(--color-border)] pt-2">
          <button
            type="button"
            data-no-drag="true"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((v) => !v)}
            className="flex min-h-[36px] w-full items-center justify-between rounded-lg px-1 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
          >
            <span>Detail, jebakan & contoh nyata</span>
            {detailsOpen ? (
              <ChevronUp className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
            )}
          </button>

          {detailsOpen && (
            <div className="mt-2 space-y-2">
              {step.tokenExplanations.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {step.tokenExplanations.slice(0, 5).map((tok, idx) => (
                    <div
                      key={`${tok.token}-${idx}`}
                      className="rounded-md border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1 text-[11px]"
                    >
                      <code className="tabular-cell font-bold text-[var(--color-primary)]">
                        {tok.token}
                      </code>
                      <span className="ml-1 text-[var(--color-muted-foreground)]">
                        — {resolveCopy(tok.roleId, copyParams)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-start gap-1.5 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-2 text-[11px]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
                <span>
                  <RichInlineText text={resolveCopy(step.pitfallWarningId, copyParams)} />
                </span>
              </div>

              <div className="flex items-start gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-2 text-[11px]">
                <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                <span>
                  <RichInlineText text={resolveCopy(step.realWorldUseCaseId, copyParams)} />
                </span>
              </div>

              {step.workedExampleId && (
                <p className="text-[11px] leading-relaxed text-[var(--color-muted-foreground)]">
                  <RichInlineText text={resolveCopy(step.workedExampleId, copyParams)} />
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
