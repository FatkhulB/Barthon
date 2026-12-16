import {
  MAX_DATAFRAME_FETCH_ROWS,
  type CheckTarget,
  type DatasetSpec,
  type PythonEngine,
  type PythonStateCheck,
  type RunResult,
  type SeedMutation,
} from "../types";

export interface TargetOutcome {
  runRes: RunResult;
  targetRes?: RunResult;
  stateChecks?: RunResult[];
}

export async function runInForkWithTarget(
  engine: PythonEngine,
  dataset: DatasetSpec,
  code: string,
  target: CheckTarget,
  mutation?: SeedMutation,
  stateChecks?: readonly PythonStateCheck[],
): Promise<TargetOutcome> {
  const forked = await engine.fork(mutation);
  try {
    let runRes = await forked.run(code, { maxRows: MAX_DATAFRAME_FETCH_ROWS, countOps: true });
    if (
      !runRes.ok &&
      runRes.error.code === "RUNTIME" &&
      runRes.error.type === "KeyError" &&
      runRes.error.message.includes("FORK_NOT_FOUND")
    ) {
      await forked.reset(dataset, mutation);
      runRes = await forked.run(code, { maxRows: MAX_DATAFRAME_FETCH_ROWS, countOps: true });
    }
    if (!runRes.ok) {
      return { runRes };
    }

    let targetRes: RunResult = runRes;
    if (target.kind === "variable") {
      targetRes = await forked.run(target.name, {
        exprOnly: true,
        countOps: false,
        maxRows: MAX_DATAFRAME_FETCH_ROWS,
      });
    } else if (target.kind === "dataframe" && target.name) {
      targetRes = await forked.run(target.name, {
        exprOnly: true,
        countOps: false,
        maxRows: MAX_DATAFRAME_FETCH_ROWS,
      });
    } else if (target.kind === "callable") {
      const callsLiteral = JSON.stringify(target.testCalls);
      const callScript = `import json as _bt_json\n[${target.name}(*_bt_args) for _bt_args in _bt_json.loads(${JSON.stringify(callsLiteral)})]`;
      targetRes = await forked.run(callScript, {
        exprOnly: true,
        countOps: true,
        maxRows: MAX_DATAFRAME_FETCH_ROWS,
      });
    }

    let checks: RunResult[] | undefined;
    if (stateChecks && stateChecks.length > 0) {
      checks = [];
      for (const check of stateChecks) {
        checks.push(
          await forked.run(check.expr, {
            exprOnly: true,
            countOps: false,
            maxRows: MAX_DATAFRAME_FETCH_ROWS,
          }),
        );
      }
    }

    return { runRes, targetRes, stateChecks: checks };
  } finally {
    await forked.dispose();
  }
}
