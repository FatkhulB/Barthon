import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChapterProgressRing } from "@/components/roadmap/ChapterProgressRing";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { StudioToolbar } from "@/components/studio/StudioToolbar";
import { TutorialPopup } from "@/components/studio/TutorialPopup";

describe("UX overhaul component SSR smoke tests", () => {
  it("renders ChapterProgressRing with 1-indexed label", () => {
    const html = renderToStaticMarkup(
      React.createElement(ChapterProgressRing, {
        chapterNumber: 3,
        completed: 2,
        total: 6,
        active: true,
      }),
    );
    expect(html).toContain(">3<");
    expect(html).toContain("<svg");
  });

  it("renders SkillRadarChart with Indonesian labels", () => {
    const html = renderToStaticMarkup(
      React.createElement(SkillRadarChart, {
        scores: {
          corePython: 80,
          dataCleaning: 50,
          pandasAnalytics: 60,
          architecturePerformance: 40,
          speedShortcuts: 70,
          automationEtl: 30,
        },
      }),
    );
    expect(html).toContain("Python Inti");
    expect(html).toContain("Pembersihan Data");
    expect(html).toContain("Analitik pandas");
    expect(html).not.toContain("Core Python");
  });

  it("renders StudioToolbar with Lainnya menu button", () => {
    const html = renderToStaticMarkup(
      React.createElement(StudioToolbar, {
        status: "idle",
        canUndo: false,
        canRedo: false,
        styleMode: "concise",
        hasGrading: false,
        engineReady: true,
        onToggleLeftPanel: () => undefined,
        onRun: () => undefined,
        onFormat: () => undefined,
        onToggleStyleMode: () => undefined,
        onToggleXRay: () => undefined,
        onCycleF4: () => undefined,
        onUndo: () => undefined,
        onRedo: () => undefined,
        onReset: () => undefined,
      }),
    );
    expect(html).toContain("Jalankan");
    expect(html).toContain("Lainnya");
    expect(html).toContain('aria-haspopup="menu"');
  });

  it("renders draggable opaque TutorialPopup anchored bottom-right with aria-expanded details", () => {
    const html = renderToStaticMarkup(
      React.createElement(TutorialPopup, {
        step: {
          id: "s1",
          stepNumber: 1,
          kind: "type_code",
          targetConstruct: "assignment",
          actionHeadlineId: "Buat variabel omzet",
          whyOperationId: "Simpan nilai awal",
          logicDisplay: "omzet = 100",
          tokenExplanations: [],
          executionStepsId: [],
          pitfallWarningId: "Jangan pakai spasi",
          realWorldUseCaseId: "Rekap kas",
          workedExampleId: "Contoh: omzet = 100",
          expectedCode: "omzet = 100",
          staticHints: ["h1", "h2", "h3"],
        },
        completed: false,
        totalSteps: 3,
        resolveCopy: (id) => id,
        onInsertExample: () => undefined,
      }),
    );
    expect(html).toContain('data-drag-handle="true"');
    expect(html).toContain('data-no-drag="true"');
    expect(html).toContain("bottom-4 right-4");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("overscroll-contain");
  });
});
