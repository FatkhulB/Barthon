import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createNodeEngine,
  type DatasetSpec,
  type GradingSpec,
  type PythonEngine,
} from "@/lib/python";
import {
  applyPythonEdit,
  buildPythonAutocomplete,
  createPythonSession,
  extractPrefixAtCursor,
  handlePythonEnterIndent,
  handlePythonTabIndent,
  MAX_UNDO_STEPS,
  pythonSessionReducer,
  requestSessionHint,
  runSessionCode,
  runSessionGrade,
  runSessionStyle,
  runSessionXRay,
  togglePythonCommentAtCursor,
} from "../python-session";

const TEST_DATASET: DatasetSpec = {
  id: "test-warung",
  title: "Test Warung",
  setupCode: "items = [10, 20, 30]\nlabel = 'kopi'",
  tables: [],
  variables: [
    { name: "items", type: "list[int]" },
    { name: "label", type: "str" },
  ],
};

const TEST_SPEC: GradingSpec = {
  referenceCode: "total = sum(items)",
  checkTarget: { kind: "variable", name: "total" },
  expectedOrderMatters: false,
  requiredConstructs: ["call:sum"],
  forbiddenConstructs: [],
  hiddenSeeds: [],
  targetAttempts: 3,
};

describe("PythonSession reducer & editor helpers", () => {
  it("tracks edit -> undo -> redo with a 100-step cap", () => {
    let state = createPythonSession({
      initialCode: "x = 0",
      dataset: TEST_DATASET,
      spec: TEST_SPEC,
      styleMode: "concise",
    });

    for (let i = 1; i <= MAX_UNDO_STEPS + 15; i += 1) {
      state = applyPythonEdit(state, `x = ${i}`, 4 + String(i).length);
    }

    expect(state.undoStack.length).toBe(MAX_UNDO_STEPS);
    expect(state.code).toBe(`x = ${MAX_UNDO_STEPS + 15}`);

    const undone = pythonSessionReducer(state, { type: "UNDO" });
    expect(undone.code).toBe(`x = ${MAX_UNDO_STEPS + 14}`);
    expect(undone.redoStack.length).toBe(1);

    const redone = pythonSessionReducer(undone, { type: "REDO" });
    expect(redone.code).toBe(`x = ${MAX_UNDO_STEPS + 15}`);
  });

  it("supports F4 cycle, Tab/Shift-Tab 4-space indent, auto-indent after ':', and # comment toggle", () => {
    let state = createPythonSession({
      initialCode: "if x == None:\npass",
      dataset: TEST_DATASET,
      cursor: 5,
    });
    state = pythonSessionReducer(state, { type: "CYCLE_F4" });
    expect(state.code).toContain("is None");
    expect(state.previewState?.kind).toBe("null_check");

    const indented = handlePythonTabIndent("alpha = 1", 0, false);
    expect(indented.code).toBe("    alpha = 1");

    const dedented = handlePythonTabIndent("    alpha = 1", 6, true);
    expect(dedented.code).toBe("alpha = 1");

    const newline = handlePythonEnterIndent("if True:", 8);
    expect(newline.code).toBe("if True:\n    ");

    const commented = togglePythonCommentAtCursor("alpha = 1", 2);
    expect(commented.code).toBe("# alpha = 1");
    const uncommented = togglePythonCommentAtCursor(commented.code, 2);
    expect(uncommented.code).toBe("alpha = 1");

    const prefix = extractPrefixAtCursor("total = su", 10);
    expect(prefix.prefix).toBe("su");
    const suggestions = buildPythonAutocomplete("total = it", 10, TEST_DATASET);
    expect(suggestions.some((s) => s.label === "items")).toBe(true);
  });

  it("enforces monotonic hint stage cap and resets cleanly", () => {
    let state = createPythonSession({
      initialCode: "total = 0",
      dataset: TEST_DATASET,
      spec: TEST_SPEC,
    });

    state = requestSessionHint(state, 2);
    expect(state.hintStage).toBe(2);
    expect(state.lastHint?.stage).toBe(2);

    // Monotonic: requesting stage 1 must not downgrade maxHintStage
    state = requestSessionHint(state, 1);
    expect(state.hintStage).toBe(2);

    state = requestSessionHint(state, 3);
    expect(state.hintStage).toBe(3);

    state = pythonSessionReducer(state, { type: "RESET" });
    expect(state.code).toBe("total = 0");
    expect(state.hintStage).toBe(0);
    expect(state.lastResult).toBeUndefined();
    expect(state.lastReport).toBeUndefined();
  });
});

describe("PythonSession with live CPython (Node worker)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
    await engine.reset(TEST_DATASET);
  }, 60_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("runs code, handles errors, recovers cleanly, applies style preserving literals", async () => {
    let state = createPythonSession({
      initialCode: "msg = 'x=1+2'\ntotal=sum(items)",
      dataset: TEST_DATASET,
      spec: TEST_SPEC,
      styleMode: "typed",
    });

    // Apply style preserves string literal content
    state = runSessionStyle(state);
    expect(state.code).toContain("'x=1+2'");

    // Run valid script
    state = await runSessionCode(engine, state);
    expect(state.lastResult?.ok).toBe(true);
    expect(state.lineage?.parseFailed).toBe(false);

    // Run error script
    state = applyPythonEdit(state, "1 / 0", 5);
    state = await runSessionCode(engine, state);
    expect(state.lastResult?.ok).toBe(false);

    // Recovers on next valid run
    state = applyPythonEdit(state, "total = sum(items)", 18);
    state = await runSessionCode(engine, state);
    expect(state.lastResult?.ok).toBe(true);

    // X-Ray trace
    state = await runSessionXRay(engine, state);
    expect(state.xray?.ok).toBe(true);
    expect(state.xrayOpen).toBe(true);

    // Grade submission
    state = await runSessionGrade(engine, state, "seed-1");
    expect(state.lastReport?.stars).toBe(3);
  }, 30_000);
});
