"use client";

import React, { useMemo, useRef, useState } from "react";
import type { DatasetSpec } from "@/lib/python";
import {
  buildPythonAutocomplete,
  extractPrefixAtCursor,
  handlePythonEnterIndent,
  handlePythonTabIndent,
  togglePythonCommentAtCursor,
} from "@/lib/studio";
import { cn } from "@/lib/utils";
import { PythonHighlightOverlay } from "./PythonHighlightOverlay";

interface PythonEditorProps {
  code: string;
  cursor: number;
  dataset: DatasetSpec;
  readOnly?: boolean;
  errorLine?: number;
  hasError?: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  shadowLayer?: React.ReactNode;
  minRows?: number;
  ariaLabel?: string;
  onChange: (code: string, cursor: number) => void;
  onCursorChange: (cursor: number) => void;
  onRun: () => void;
  onFormat: () => void;
  onToggleXRay: () => void;
  onCycleF4: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onEscape?: () => void;
}

export function PythonEditor({
  code,
  cursor,
  dataset,
  readOnly = false,
  errorLine,
  hasError = false,
  textareaRef: externalRef,
  shadowLayer,
  minRows = 6,
  ariaLabel = "Editor kode Python",
  onChange,
  onCursorChange,
  onRun,
  onFormat,
  onToggleXRay,
  onCycleF4,
  onUndo,
  onRedo,
  onEscape,
}: PythonEditorProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const editorRef = externalRef ?? internalRef;
  const [scrollPos, setScrollPos] = useState({ top: 0, left: 0 });
  const [acOpen, setAcOpen] = useState(false);
  const [acIndex, setAcIndex] = useState(0);

  const suggestions = useMemo(
    () => (acOpen ? buildPythonAutocomplete(code, cursor, dataset) : []),
    [acOpen, code, cursor, dataset],
  );
  const lineCount = Math.max(minRows, code.split("\n").length);

  const setSelectionDeferred = (nextCursor: number) => {
    requestAnimationFrame(() => {
      editorRef.current?.focus();
      editorRef.current?.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const applyCompletion = (label: string) => {
    const { start } = extractPrefixAtCursor(code, cursor);
    const nextCode = code.slice(0, start) + label + code.slice(cursor);
    const nextCursor = start + label.length;
    onChange(nextCode, nextCursor);
    setAcOpen(false);
    setSelectionDeferred(nextCursor);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;

    if (acOpen && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setAcIndex((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setAcIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && !mod) {
        e.preventDefault();
        applyCompletion(suggestions[acIndex]?.label ?? suggestions[0].label);
        return;
      }
    }

    if (e.key === "Escape") {
      e.preventDefault();
      if (acOpen) {
        setAcOpen(false);
        return;
      }
      e.currentTarget.blur();
      onEscape?.();
      return;
    }

    if (mod && e.key === "Enter") {
      e.preventDefault();
      setAcOpen(false);
      onRun();
      return;
    }
    if (mod && e.shiftKey && (e.key === "F" || e.key === "f")) {
      e.preventDefault();
      onFormat();
      return;
    }
    if (mod && e.shiftKey && (e.key === "E" || e.key === "e")) {
      e.preventDefault();
      onToggleXRay();
      return;
    }
    if (e.key === "F4") {
      e.preventDefault();
      onCycleF4();
      return;
    }
    if (mod && e.key === "/") {
      e.preventDefault();
      const next = togglePythonCommentAtCursor(code, cursor);
      onChange(next.code, next.cursor);
      setSelectionDeferred(next.cursor);
      return;
    }
    if (mod && e.key === " ") {
      e.preventDefault();
      setAcOpen(true);
      setAcIndex(0);
      return;
    }
    if (mod && !e.shiftKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      onUndo();
      return;
    }
    if (mod && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
      e.preventDefault();
      onRedo();
      return;
    }
    if (e.key === "Tab" && !mod && !readOnly) {
      e.preventDefault();
      const next = handlePythonTabIndent(code, cursor, e.shiftKey);
      onChange(next.code, next.cursor);
      setSelectionDeferred(next.cursor);
      return;
    }
    if (e.key === "Enter" && !mod && !e.shiftKey && !readOnly) {
      e.preventDefault();
      const next = handlePythonEnterIndent(code, cursor);
      onChange(next.code, next.cursor);
      setSelectionDeferred(next.cursor);
    }
  };

  return (
    <div
      className={cn(
        "relative flex overflow-hidden rounded-xl border border-[var(--color-input-border,var(--color-border))] bg-[var(--color-card)] transition-colors focus-within:border-[var(--color-ring)]",
        hasError && "code-error-shake border-[var(--color-destructive)]",
      )}
    >
      <div
        aria-hidden="true"
        className="tabular-cell shrink-0 select-none border-r border-[var(--color-border)] bg-[var(--color-header-surface,var(--color-muted))] px-2.5 py-3 text-right text-[12px] leading-6 text-[var(--color-muted-foreground)]"
      >
        {Array.from({ length: lineCount }).map((_, idx) => (
          <div
            key={idx}
            className={cn(errorLine === idx + 1 && "font-bold text-[var(--color-destructive)]")}
          >
            {idx + 1}
          </div>
        ))}
      </div>

      <div className="relative min-h-[144px] flex-1">
        {shadowLayer && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div style={{ transform: `translate(${-scrollPos.left}px, ${-scrollPos.top}px)` }}>
              {shadowLayer}
            </div>
          </div>
        )}
        <PythonHighlightOverlay
          code={code}
          scrollTop={scrollPos.top}
          scrollLeft={scrollPos.left}
          errorLine={errorLine}
        />
        <textarea
          ref={editorRef}
          value={code}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          onChange={(e) => {
            const nextCursor = e.target.selectionStart ?? e.target.value.length;
            onChange(e.target.value, nextCursor);
            const { prefix, afterDot } = extractPrefixAtCursor(e.target.value, nextCursor);
            setAcOpen(prefix.length >= 2 || afterDot);
            setAcIndex(0);
          }}
          onSelect={(e) => onCursorChange(e.currentTarget.selectionStart ?? 0)}
          onScroll={(e) =>
            setScrollPos({ top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft })
          }
          onKeyDown={handleKeyDown}
          onBlur={() => setTimeout(() => setAcOpen(false), 120)}
          className="tabular-cell relative z-10 h-full w-full resize-y bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-transparent caret-[var(--color-primary)] outline-none"
          style={{ minHeight: `${Math.max(minRows, 6) * 24 + 24}px` }}
        />

        {acOpen && suggestions.length > 0 && (
          <ul
            role="listbox"
            aria-label="Saran kode Python"
            className="absolute right-3 bottom-2 z-30 max-h-48 w-64 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-popover)] p-1 shadow-lg"
          >
            {suggestions.map((item, idx) => (
              <li
                key={`${item.kind}-${item.label}`}
                role="option"
                aria-selected={idx === acIndex}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyCompletion(item.label);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs",
                  idx === acIndex
                    ? "bg-[var(--color-primary)] text-[var(--color-primary-foreground)]"
                    : "text-[var(--color-foreground)] hover:bg-[var(--color-muted)]",
                )}
              >
                <span className="tabular-cell font-semibold">{item.label}</span>
                <span className="text-[10px] opacity-75">{item.detail ?? item.kind}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
