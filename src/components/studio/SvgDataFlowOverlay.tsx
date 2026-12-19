"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { LineageGraph } from "@/lib/python";
import { cn } from "@/lib/utils";

interface ConnectorPath {
  key: string;
  d: string;
  slot: number;
  label: string;
}

const REF_DASH_PATTERNS: Record<number, string> = {
  1: "",
  2: "6 3",
  3: "2 2",
  4: "8 3 2 3",
  5: "4 4",
  6: "10 2 2 2",
};

interface SvgDataFlowOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  lineage?: LineageGraph;
  mode: "precedents" | "dependents";
  onModeChange: (mode: "precedents" | "dependents") => void;
  revision: number;
}

export function SvgDataFlowOverlay({
  containerRef,
  lineage,
  mode,
  onModeChange,
  revision,
}: SvgDataFlowOverlayProps) {
  const [paths, setPaths] = useState<ConnectorPath[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const links = useMemo(() => lineage?.links ?? [], [lineage]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container || links.length === 0) {
        setPaths([]);
        return;
      }
      const cRect = container.getBoundingClientRect();
      setSize({ width: container.scrollWidth, height: container.scrollHeight });

      const next: ConnectorPath[] = [];
      for (const link of links.slice(0, 6)) {
        const srcEl = container.querySelector<HTMLElement>(
          link.column
            ? `[data-schema-col="${link.fromSource}.${link.column}"]`
            : `[data-schema-source="${link.fromSource}"]`,
        );
        const dstEl = link.column
          ? container.querySelector<HTMLElement>(`[data-result-col="${link.column}"]`)
          : null;
        if (!srcEl || !dstEl) continue;

        const sr = srcEl.getBoundingClientRect();
        const dr = dstEl.getBoundingClientRect();
        const x1 = sr.right - cRect.left + container.scrollLeft;
        const y1 = sr.top + sr.height / 2 - cRect.top + container.scrollTop;
        const x2 = dr.left + dr.width / 2 - cRect.left + container.scrollLeft;
        const y2 = dr.top - cRect.top + container.scrollTop;
        const cx = (x1 + x2) / 2;
        const d =
          mode === "dependents"
            ? `M ${x2} ${y2} C ${cx} ${y2}, ${cx} ${y1}, ${x1} ${y1}`
            : `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;

        next.push({
          key: `${link.slot}-${link.fromSource}-${link.toTarget}-${link.toLine}`,
          d,
          slot: link.slot,
          label: `${link.fromSource}${link.column ? `.${link.column}` : ""} → ${link.toTarget}`,
        });
      }
      setPaths(next);
    });
    return () => cancelAnimationFrame(raf);
  }, [containerRef, links, mode, revision]);

  if (!lineage || links.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-header-surface)] px-3 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[var(--color-muted-foreground)]">
            Aliran Data:
          </span>
          {links.slice(0, 6).map((l) => (
            <span
              key={`${l.slot}-${l.fromSource}-${l.toTarget}-${l.toLine}`}
              className="tabular-cell inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 py-0.5 text-[11px]"
            >
              <span
                className="rounded px-1 font-bold text-white"
                style={{ backgroundColor: `var(--color-ref-${l.slot})` }}
              >
                {l.slot}
              </span>
              <span>
                {l.fromSource}
                {l.column ? `.${l.column}` : ""} → {l.toTarget}
              </span>
            </span>
          ))}
          {lineage.overflowCount > 0 && (
            <span className="tabular-cell text-[11px] text-[var(--color-muted-foreground)]">
              +{lineage.overflowCount} lainnya
            </span>
          )}
        </div>

        <div className="inline-flex rounded-md border border-[var(--color-border)] bg-[var(--color-card)] p-0.5">
          {(["precedents", "dependents"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              className={cn(
                "rounded px-2 py-0.5 text-[11px] font-medium",
                mode === m
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              {m === "precedents" ? "Sumber → Hasil" : "Hasil → Sumber"}
            </button>
          ))}
        </div>
      </div>

      {paths.length > 0 && size.width > 0 && (
        <svg
          aria-hidden="true"
          width={size.width}
          height={size.height}
          className="pointer-events-none absolute inset-0 z-20 overflow-visible"
        >
          {paths.map((p) => (
            <path
              key={p.key}
              d={p.d}
              fill="none"
              stroke={`var(--color-ref-${p.slot})`}
              strokeWidth={2}
              strokeDasharray={REF_DASH_PATTERNS[p.slot] || undefined}
              className="connector-flow opacity-75"
            />
          ))}
        </svg>
      )}
    </div>
  );
}
