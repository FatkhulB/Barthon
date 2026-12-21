"use client";

import React, { useState } from "react";
import { Radar, Table2 } from "lucide-react";
import { RADAR_AXES, type RadarAxis } from "@/lib/progress";

interface SkillRadarChartProps {
  scores: Record<RadarAxis, number>;
}

const AXIS_LABELS: Record<RadarAxis, string> = {
  corePython: "Python Inti",
  dataCleaning: "Pembersihan Data",
  pandasAnalytics: "Analitik pandas",
  architecturePerformance: "Arsitektur & Perf",
  speedShortcuts: "Kecepatan & Dojo",
  automationEtl: "ETL & Otomasi",
};

export function SkillRadarChart({ scores }: SkillRadarChartProps) {
  const [showTable, setShowTable] = useState(false);
  const cx = 150;
  const cy = 140;
  const radius = 92;

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / RADAR_AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const dataPoints = RADAR_AXES.map((axis, idx) => {
    const val = Math.max(0, Math.min(100, scores[axis] ?? 0));
    return pointAt(idx, val / 100);
  });
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--color-foreground)]">
          Radar Keahlian 6 Sumbu
        </h2>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--color-muted)]"
        >
          {showTable ? (
            <>
              <Radar className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Grafik
            </>
          ) : (
            <>
              <Table2 className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Tabel
            </>
          )}
        </button>
      </div>

      {showTable ? (
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-[var(--color-muted-foreground)]">
              <th className="py-2 font-semibold">Sumbu Keahlian</th>
              <th className="py-2 text-right font-semibold">Skor</th>
            </tr>
          </thead>
          <tbody>
            {RADAR_AXES.map((axis) => (
              <tr key={axis} className="border-b border-[var(--color-border)] last:border-b-0">
                <td className="py-2 font-medium text-[var(--color-foreground)]">
                  {AXIS_LABELS[axis]}
                </td>
                <td className="tabular-cell py-2 text-right font-bold text-[var(--color-primary)]">
                  {Math.round(scores[axis] ?? 0)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex justify-center">
          <svg
            viewBox="0 0 300 280"
            className="h-64 w-full max-w-[300px]"
            role="img"
            aria-label="Grafik radar enam sumbu keahlian Python"
          >
            {[0.25, 0.5, 0.75, 1].map((ring) => (
              <polygon
                key={ring}
                points={RADAR_AXES.map((_, idx) => {
                  const p = pointAt(idx, ring);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                }).join(" ")}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="1"
              />
            ))}
            {RADAR_AXES.map((axis, idx) => {
              const outer = pointAt(idx, 1);
              const labelPt = pointAt(idx, 1.24);
              return (
                <g key={axis}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="var(--color-border)"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="var(--color-muted-foreground)"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {AXIS_LABELS[axis]}
                  </text>
                </g>
              );
            })}
            <polygon
              points={polygonStr}
              fill="var(--color-primary)"
              fillOpacity="0.24"
              stroke="var(--color-primary)"
              strokeWidth="2"
            />
            {dataPoints.map((pt, idx) => (
              <circle key={idx} cx={pt.x} cy={pt.y} r="3.5" fill="var(--color-accent)" />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
