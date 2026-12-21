"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { defaultCatalog } from "@/data";
import type { MissionBranchSpec, MissionSpec } from "@/lib/catalog";
import type { LessonPositionInfo } from "@/lib/learning/lesson-position";
import { useProgress } from "@/lib/progress";
import { buildTutorialPlan, maskForChallenge } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { RichInlineText } from "@/components/ui/RichInlineText";
import { DatasetExplorer } from "./DatasetExplorer";
import { DeepConceptPanel } from "./DeepConceptPanel";
import { ErrorAnatomy } from "./ErrorAnatomy";
import { ExecutionXRayDrawer } from "./ExecutionXRayDrawer";
import { MobileSnippetDeck } from "./MobileSnippetDeck";
import { OutputInspector } from "./OutputInspector";
import { PostCompletionBariModal } from "./PostCompletionBariModal";
import { PythonEditor } from "./PythonEditor";
import { ShadowTextLayer } from "./ShadowTextLayer";
import { StepChecklist } from "./StepChecklist";
import { StructurePreviewLive } from "./StructurePreviewLive";
import { StudioMissionHeader } from "./StudioMissionHeader";
import { StudioOverlays } from "./StudioOverlays";
import { StudioToolbar } from "./StudioToolbar";
import { SvgDataFlowOverlay } from "./SvgDataFlowOverlay";
import { TutorialPopup } from "./TutorialPopup";
import { usePythonSession } from "./usePythonSession";

interface PythonStudioProps {
  mission: MissionSpec;
  branches: MissionBranchSpec[];
  activeBranchId?: string;
  initialMode?: "tutorial" | "challenge";
  seed?: string;
  nextMissionHref?: string;
  lessonPosition?: LessonPositionInfo | null;
  onBranchChange: (branchId: string) => void;
  onRetryDynamic: () => void;
}

const LEFT_PANEL_STORAGE_KEY = "barthon-studio-left-collapsed";

export function PythonStudio({
  mission,
  branches,
  activeBranchId,
  initialMode = "tutorial",
  seed = "default",
  nextMissionHref,
  lessonPosition,
  onBranchChange,
  onRetryDynamic,
}: PythonStudioProps) {
  const { state: progressState, summary, record } = useProgress();
  const [mode, setMode] = useState<"tutorial" | "challenge">(initialMode);
  const [lineageMode, setLineageMode] = useState<"precedents" | "dependents">("precedents");
  const [modalOpen, setModalOpen] = useState(false);
  const [lineageRev, setLineageRev] = useState(0);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      setLeftCollapsed(window.localStorage.getItem(LEFT_PANEL_STORAGE_KEY) === "1");
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLeftPanel = () => {
    setLeftCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LEFT_PANEL_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const activeBranch = branches.find((b) => b.branchId === activeBranchId);
  const effectiveMission = activeBranch?.mission ?? mission;
  const dataset = useMemo(
    () => activeBranch?.datasetOverride ?? defaultCatalog.dataset(effectiveMission.datasetId),
    [activeBranch, effectiveMission.datasetId],
  );
  const resolveCopy = (id: string, params?: Record<string, string | number | boolean>) =>
    defaultCatalog.hasCopy(id) ? defaultCatalog.copy(id, params) : id;

  const session = usePythonSession({
    initialCode: effectiveMission.starterCode,
    dataset,
    spec: effectiveMission.gradingSpec,
    styleMode: progressState.preferences.styleMode,
    styleHints: effectiveMission.styleHints,
    seed,
  });

  const plan = useMemo(
    () =>
      buildTutorialPlan({
        steps: effectiveMission.steps,
        referenceCode: effectiveMission.gradingSpec.referenceCode,
        currentCode: session.state.code,
        lastReport: session.state.lastReport,
      }),
    [effectiveMission, session.state.code, session.state.lastReport],
  );

  const activeStep = plan.steps[plan.activeStepIndex];
  const shadowTarget =
    mode === "tutorial"
      ? (activeStep?.spec.expectedCode || effectiveMission.gradingSpec.referenceCode)
      : maskForChallenge(effectiveMission.gradingSpec.referenceCode);

  const insertToken = (token: string) => {
    const pos = session.state.cursor;
    const nextCode = session.state.code.slice(0, pos) + token + session.state.code.slice(pos);
    const nextCursor = pos + token.length;
    session.dispatch({ type: "EDIT", code: nextCode, cursor: nextCursor });
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleRun = async () => {
    await session.run();
    setLineageRev((n) => n + 1);
  };

  const handleCheck = async () => {
    const report = await session.grade(seed);
    if (!report) return;
    const attemptId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${effectiveMission.id}-${Date.now()}`;
    record({
      type: "mission_completed",
      localAttemptId: attemptId,
      missionId: mission.id,
      submittedCode: session.state.code,
      stars: report.stars,
      efficiencyScore: report.efficiencyScore,
      durationMs: Math.max(0, Date.now() - session.state.startedAtMs),
      hintsUsed: session.state.hintStage,
      diagnosticCodes: report.diagnostics.map((d) => d.code),
    });
    if (report.stars > 0) setModalOpen(true);
  };

  const handleHint = () => {
    const nextStage = Math.min(3, Math.max(1, session.state.hintStage + 1)) as 1 | 2 | 3;
    session.requestHint(nextStage);
  };

  const errorLine =
    session.state.lastResult && !session.state.lastResult.ok
      ? session.state.lastResult.error.lineno
      : undefined;

  const progressRatio =
    plan.totalSteps > 0 ? plan.completedCount / plan.totalSteps : 0;

  return (
    <div ref={containerRef} className="relative flex flex-col gap-3">
      <StudioMissionHeader
        mission={mission}
        title={resolveCopy(effectiveMission.titleId, effectiveMission.copyParams)}
        subtitle={resolveCopy(effectiveMission.subtitleId, effectiveMission.copyParams)}
        mode={mode}
        branches={branches}
        activeBranchId={activeBranchId}
        bestStars={summary.stars[mission.id] ?? 0}
        lessonPosition={lessonPosition}
        progressRatio={progressRatio}
        checking={session.state.status === "grading"}
        onCheck={handleCheck}
        onModeChange={setMode}
        onBranchChange={onBranchChange}
      />

      <div className="rounded-2xl border border-transparent bg-[var(--color-card)] px-4 py-3 text-xs leading-relaxed text-[var(--color-foreground)] shadow-[0_0_0_1px_var(--color-border)]">
        <RichInlineText text={resolveCopy(effectiveMission.briefId, effectiveMission.copyParams)} />
      </div>

      {mode === "tutorial" && activeStep && (
        <TutorialPopup
          step={activeStep.spec}
          completed={activeStep.completed}
          totalSteps={plan.totalSteps}
          resolveCopy={resolveCopy}
          copyParams={effectiveMission.copyParams}
          onInsertExample={insertToken}
        />
      )}

      <div
        className={cn(
          "grid gap-4",
          leftCollapsed ? "lg:grid-cols-1" : "lg:grid-cols-[260px_minmax(0,1fr)]",
        )}
      >
        {!leftCollapsed && (
          <div className="space-y-4">
            <DatasetExplorer
              dataset={dataset}
              lineage={session.state.lineage?.links}
              onInsertToken={insertToken}
            />
            {mode === "tutorial" && (
              <StepChecklist
                plan={plan}
                resolveCopy={resolveCopy}
                copyParams={effectiveMission.copyParams}
              />
            )}
          </div>
        )}

        <div className="min-w-0 space-y-3">
          <StudioToolbar
            status={session.state.status}
            canUndo={session.state.undoStack.length > 0}
            canRedo={session.state.redoStack.length > 0}
            styleMode={session.state.styleMode}
            hasGrading={false}
            engineReady={session.engineReady}
            leftCollapsed={leftCollapsed}
            onToggleLeftPanel={toggleLeftPanel}
            onRun={handleRun}
            onFormat={() => session.dispatch({ type: "APPLY_STYLE" })}
            onToggleStyleMode={() =>
              session.dispatch({
                type: "SET_STYLE_MODE",
                styleMode: session.state.styleMode === "typed" ? "concise" : "typed",
              })
            }
            onToggleXRay={session.traceXRay}
            onCycleF4={() => session.dispatch({ type: "CYCLE_F4" })}
            onHint={handleHint}
            onUndo={() => session.dispatch({ type: "UNDO" })}
            onRedo={() => session.dispatch({ type: "REDO" })}
            onReset={() => void session.reset()}
          />

          <StructurePreviewLive preview={session.state.previewState} resolveCopy={resolveCopy} />

          <PythonEditor
            code={session.state.code}
            cursor={session.state.cursor}
            dataset={dataset}
            textareaRef={textareaRef}
            errorLine={errorLine}
            hasError={session.state.lastResult?.ok === false}
            shadowLayer={
              mode === "tutorial" ? (
                <ShadowTextLayer
                  currentCode={session.state.code}
                  targetCode={shadowTarget}
                  enabled={true}
                />
              ) : undefined
            }
            onChange={(code, cursor) => session.dispatch({ type: "EDIT", code, cursor })}
            onCursorChange={(cursor) => session.dispatch({ type: "CURSOR", cursor })}
            onRun={handleRun}
            onFormat={() => session.dispatch({ type: "APPLY_STYLE" })}
            onToggleXRay={session.traceXRay}
            onCycleF4={() => session.dispatch({ type: "CYCLE_F4" })}
            onUndo={() => session.dispatch({ type: "UNDO" })}
            onRedo={() => session.dispatch({ type: "REDO" })}
          />

          <MobileSnippetDeck
            onInsertToken={insertToken}
            onBackspace={() => {
              const pos = session.state.cursor;
              if (pos <= 0) return;
              session.dispatch({ type: "EDIT", code: session.state.code.slice(0, pos - 1) + session.state.code.slice(pos), cursor: pos - 1 });
            }}
            onCycleF4={() => session.dispatch({ type: "CYCLE_F4" })}
            onRun={handleRun}
          />

          <StudioOverlays hintStage={session.state.hintStage} lastHint={session.state.lastHint} resolveCopy={resolveCopy} onRequestHint={(stage) => session.requestHint(stage)} />
          <SvgDataFlowOverlay containerRef={containerRef} lineage={session.state.lineage} mode={lineageMode} onModeChange={setLineageMode} revision={lineageRev} />
          <OutputInspector result={session.state.lastResult} lineage={session.state.lineage?.links} />
          <ErrorAnatomy diagnostics={session.state.lastReport?.diagnostics ?? []} report={session.state.lastReport} resolveCopy={resolveCopy} />

          <ExecutionXRayDrawer
            open={session.state.xrayOpen}
            xray={session.state.xray}
            heap={session.state.heap}
            stepIndex={session.state.xrayStep}
            resolveCopy={resolveCopy}
            onStepChange={(step) => session.dispatch({ type: "SET_XRAY_STEP", step })}
            onClose={() => session.dispatch({ type: "SET_XRAY_OPEN", open: false })}
          />
        </div>
      </div>

      <DeepConceptPanel
        lesson={effectiveMission.deepLesson}
        resolveCopy={resolveCopy}
        copyParams={effectiveMission.copyParams}
      />

      <PostCompletionBariModal
        open={modalOpen}
        stars={session.state.lastReport?.stars ?? 0}
        mission={mission}
        branches={branches}
        nextMissionHref={nextMissionHref}
        onClose={() => setModalOpen(false)}
        onRetryDynamic={onRetryDynamic}
      />
    </div>
  );
}
