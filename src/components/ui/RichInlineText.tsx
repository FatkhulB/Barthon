"use client";

import React from "react";

interface RichInlineTextProps {
  text: string;
  className?: string;
}

/** Renders inline backtick code spans safely without dangerouslySetInnerHTML. */
export function RichInlineText({ text, className }: RichInlineTextProps) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
          return (
            <code
              key={idx}
              className="tabular-cell rounded border border-[var(--color-border)] bg-[var(--color-muted)] px-1 py-0.5 text-[0.9em] font-medium text-[var(--color-primary)]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
