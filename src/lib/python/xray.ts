import type { PythonEngine, XRayResult, XRayStep } from "./types";

export interface XRayOptions {
  maxSteps?: number;
  onLimit?: "truncate" | "error";
}

function refineExplanationKey(step: XRayStep, isFinalTruncated: boolean): string {
  if (isFinalTruncated) return "xray.step_limit";
  if (step.event === "call" || step.event === "return" || step.event === "exception") {
    return `xray.${step.event}`;
  }
  if (step.dataframePreview) return "xray.dataframe_transform";
  if (step.changedKeys.length > 0) return "xray.assign";
  if (step.stdoutDelta.length > 0) return "xray.stdout";
  return step.explanationKey || "xray.line";
}

/**
 * Runs non-rewriting CPython `sys.settrace` Execution X-Ray inside an isolated
 * namespace clone (`fork` / `_clone_ns`) without mutating the parent sandbox.
 */
export async function buildExecutionXRay(
  engine: PythonEngine,
  code: string,
  opts?: XRayOptions,
): Promise<XRayResult> {
  const maxSteps = opts?.maxSteps ?? 200;
  const result = await engine.traceXRay(code, { maxSteps });
  if (!result.ok) {
    return result;
  }

  if (result.truncated && opts?.onLimit === "error") {
    return {
      ok: false,
      error: {
        code: "TIMEOUT",
        type: "StepLimitError",
        message: `STEP_LIMIT:${maxSteps}`,
      },
    };
  }

  const lastIdx = result.steps.length - 1;
  const steps: XRayStep[] = result.steps.map((step, idx) => ({
    ...step,
    explanationKey: refineExplanationKey(step, result.truncated && idx === lastIdx),
  }));

  return {
    ok: true,
    steps,
    truncated: result.truncated,
    ...(result.truncated ? { limitReason: "STEP_LIMIT" as const } : {}),
  };
}
