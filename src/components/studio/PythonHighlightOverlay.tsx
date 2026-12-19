"use client";

import React, { useMemo } from "react";
import { scanPython, type PyTokenKind } from "@/lib/python";

interface PythonHighlightOverlayProps {
  code: string;
  scrollTop: number;
  scrollLeft: number;
  errorLine?: number;
}

const TOKEN_CLASSES: Record<PyTokenKind, string> = {
  keyword: "font-semibold text-[var(--color-primary)]",
  builtin: "font-medium text-[var(--color-accent-strong,var(--color-accent))]",
  decorator: "font-medium text-[var(--color-ref-4)]",
  string: "text-[var(--color-success)]",
  fstring: "text-[var(--color-success)]",
  number: "text-[var(--color-warning)]",
  comment: "italic text-[var(--color-muted-foreground)]",
  operator: "text-[var(--color-foreground)]",
  punct: "text-[var(--color-muted-foreground)]",
  ident: "text-[var(--color-foreground)]",
  whitespace: "",
  unknown: "text-[var(--color-destructive)]",
};

export function PythonHighlightOverlay({
  code,
  scrollTop,
  scrollLeft,
  errorLine,
}: PythonHighlightOverlayProps) {
  const tokens = useMemo(() => scanPython(code), [code]);
  const lines = useMemo(() => code.split("\n"), [code]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="tabular-cell relative min-h-full whitespace-pre px-3 py-3 text-[13px] leading-6"
        style={{ transform: `translate(${-scrollLeft}px, ${-scrollTop}px)` }}
      >
        {errorLine && errorLine >= 1 && errorLine <= lines.length && (
          <div
            className="absolute right-0 left-0 bg-[var(--color-destructive)]/12"
            style={{ top: `${12 + (errorLine - 1) * 24}px`, height: "24px" }}
          />
        )}
        <pre className="m-0 font-mono text-[13px] leading-6 whitespace-pre">
          {tokens.map((tok, idx) => (
            <span key={idx} className={TOKEN_CLASSES[tok.kind]}>
              {tok.text}
            </span>
          ))}
          {code.endsWith("\n") ? " " : null}
        </pre>
      </div>
    </div>
  );
}
