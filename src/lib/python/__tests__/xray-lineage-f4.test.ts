import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildExecutionXRay,
  captureHeapGraph,
  createNodeEngine,
  cycleF4,
  extractLineage,
  lineageOverflow,
  previewStructureState,
  type DatasetSpec,
  type PythonEngine,
} from "../index";

const WARUNG_DATASET: DatasetSpec = {
  id: "warung-kas",
  title: "Kas Warung",
  setupCode: `
transaksi = [
    {"sku": "KOPI", "qty": 3, "harga": 5000},
    {"sku": "TEH", "qty": 2, "harga": 4000},
]
tarif_ppn = 0.11
`,
  tables: [],
  variables: [
    { name: "transaksi", type: "list[dict]" },
    { name: "tarif_ppn", type: "float" },
  ],
};

const POS_PANDAS_DATASET: DatasetSpec = {
  id: "pos-kafe",
  title: "POS Kafe",
  requiresPandas: true,
  setupCode: `
import pandas as pd

df_pos = pd.DataFrame({
    "cabang": ["Jakarta", "Bandung", "Jakarta"],
    "sku": ["KOPI", "TEH", "ROTI"],
    "qty": [3, 2, 5],
    "harga": [15000, 12000, 10000],
})
`,
  tables: [
    {
      name: "df_pos",
      columns: [
        { name: "cabang", dtype: "object" },
        { name: "sku", dtype: "object" },
        { name: "qty", dtype: "int64" },
        { name: "harga", dtype: "int64" },
      ],
    },
  ],
  variables: [{ name: "df_pos", type: "DataFrame" }],
};

describe("buildExecutionXRay (sys.settrace)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("traces loops, function calls/returns, stdoutDelta, and leaves parent sandbox unmutated", async () => {
    await engine.reset(WARUNG_DATASET);
    await engine.run(`saldo = 50000`);

    const xray = await buildExecutionXRay(
      engine,
      `
def hitung_subtotal(row):
    return row["qty"] * row["harga"]

total = 0
for item in transaksi:
    sub = hitung_subtotal(item)
    total += sub
    print(sub)
transaksi.append({"sku": "MUTASI", "qty": 1, "harga": 1})
saldo = -999
`,
    );

    expect(xray.ok).toBe(true);
    if (!xray.ok) return;

    expect(xray.truncated).toBe(false);
    expect(xray.steps.some((s) => s.event === "call" && s.scopeName === "hitung_subtotal")).toBe(true);
    expect(xray.steps.some((s) => s.event === "return" && s.scopeName === "hitung_subtotal")).toBe(true);
    expect(xray.steps.some((s) => s.codeLine.includes("total += sub"))).toBe(true);
    expect(xray.steps.some((s) => s.changedKeys.includes("total"))).toBe(true);
    expect(xray.steps.some((s) => s.stdoutDelta.includes("15000"))).toBe(true);
    expect(xray.steps.every((s) => s.explanationKey.startsWith("xray."))).toBe(true);

    // Tracing inside a fork uses the fork's isolated namespace without mutating parent
    const forked = await engine.fork({
      id: "extra-row",
      kind: "extra_rows",
      setupCode: `transaksi.append({"sku": "SUSU", "qty": 1, "harga": 6000})`,
    });
    const forkXray = await buildExecutionXRay(forked, `jumlah = len(transaksi)\njumlah`);
    expect(forkXray.ok).toBe(true);
    if (forkXray.ok) {
      const returnStep = forkXray.steps.find((s) => s.event === "return" && s.scopeName === "module");
      expect(returnStep?.locals.find((v) => v.name === "jumlah")?.repr).toBe("3");
    }
    await forked.dispose();

    // Parent sandbox must not be mutated and sys.settrace must be cleanly restored
    const after = await engine.run(`(saldo, len(transaksi), "total" in globals())`);
    expect(after.ok).toBe(true);
    if (after.ok) {
      expect(after.valueJson).toBe("[50000,2,false]");
      expect(after.opCount).toBeGreaterThan(0);
    }
  });

  it("captures DataFrame previews per step and caps runaway loops with STEP_LIMIT", async () => {
    await engine.reset(POS_PANDAS_DATASET);

    const dfXray = await buildExecutionXRay(
      engine,
      `
df_aktif = df_pos[df_pos["qty"] >= 2].copy()
df_aktif["omzet"] = df_aktif["qty"] * df_aktif["harga"]
`,
    );

    expect(dfXray.ok).toBe(true);
    if (dfXray.ok) {
      const dfStep = dfXray.steps.find(
        (s) => s.dataframePreview && s.dataframePreview.columns.includes("omzet"),
      );
      expect(dfStep).toBeDefined();
      expect(dfStep?.dataframePreview?.rows.length).toBeLessThanOrEqual(10);
      expect(dfStep?.dataframePreview?.columns.length).toBeLessThanOrEqual(8);
    }

    const runawayTruncated = await buildExecutionXRay(engine, `i = 0\nwhile True:\n    i += 1`, {
      maxSteps: 20,
    });
    expect(runawayTruncated.ok).toBe(true);
    if (runawayTruncated.ok) {
      expect(runawayTruncated.truncated).toBe(true);
      expect(runawayTruncated.steps).toHaveLength(20);
      expect(runawayTruncated.limitReason).toBe("STEP_LIMIT");
    }

    const runawayErr = await buildExecutionXRay(engine, `while True:\n    pass`, {
      maxSteps: 15,
      onLimit: "error",
    });
    expect(runawayErr.ok).toBe(false);
    if (!runawayErr.ok) {
      expect(runawayErr.error.code).toBe("TIMEOUT");
      expect(runawayErr.error.message).toContain("STEP_LIMIT");
    }

    // Engine remains clean after STEP_LIMIT / sys.settrace finally cleanup
    const check = await engine.run(`len(df_pos)`);
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.valueJson).toBe("3");
    }
  }, 30_000);

  it("clears per-frame fingerprint state on return so repeated loop calls do not inherit stale id(frame)", async () => {
    await engine.reset(WARUNG_DATASET);
    const xray = await buildExecutionXRay(
      engine,
      `
def double(x):
    y = x * 2
    return y

for n in [1, 1]:
    double(n)
`,
    );

    expect(xray.ok).toBe(true);
    if (!xray.ok) return;

    const callSteps = xray.steps.filter((s) => s.event === "call" && s.scopeName === "double");
    expect(callSteps).toHaveLength(2);
    expect(callSteps[0].changedKeys).toContain("x");
    expect(callSteps[1].changedKeys).toContain("x");

    const returnLineSteps = xray.steps.filter(
      (s) => s.event === "line" && s.scopeName === "double" && s.codeLine.includes("return y"),
    );
    expect(returnLineSteps).toHaveLength(2);
    expect(returnLineSteps[0].changedKeys).toContain("y");
    expect(returnLineSteps[1].changedKeys).toContain("y");
  });
});

describe("extractLineage (AST def-use & DataFrame column lineage)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("extracts DataFrame column & variable lineage capped at 6 slots with lineageOverflow", async () => {
    const code = `
df_clean = df_pos[df_pos["qty"] > 0].copy()
df_clean["omzet"] = df_clean["qty"] * df_clean["harga"]
rekap = df_clean.groupby("cabang", as_index=False)["omzet"].sum()
top_sku = df_clean.sort_values("qty", ascending=False)["sku"]
ringkas = rekap.merge(top_sku, how="left")
`;
    const links = await extractLineage(engine, code, POS_PANDAS_DATASET);

    expect(links.length).toBeLessThanOrEqual(6);
    expect(links.length).toBe(6);
    expect(links.map((l) => l.slot)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(links.some((l) => l.fromSource.includes("df_pos.qty") && l.toTarget === "df_clean")).toBe(
      true,
    );
    expect(lineageOverflow(links)).toBeGreaterThan(0);
  });

  it("returns exact links without overflow when total links <= 6", async () => {
    const code = `
a = tarif_ppn * 100
b = a + 10
`;
    const links = await extractLineage(engine, code, WARUNG_DATASET);
    expect(links.length).toBe(2);
    expect(links[0]).toMatchObject({
      slot: 1,
      fromSource: "tarif_ppn",
      toLine: 2,
      toTarget: "a",
    });
    expect(links[1]).toMatchObject({
      slot: 2,
      fromSource: "a",
      toLine: 3,
      toTarget: "b",
    });
    expect(lineageOverflow(links)).toBe(0);
  });
});

describe("captureHeapGraph (CPython id() aliasing vs copy/deepcopy)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("distinguishes aliasing (b = a) from shallow copy (a.copy()) and copy.deepcopy()", async () => {
    await engine.reset(WARUNG_DATASET);
    const snap = await captureHeapGraph(
      engine,
      `
import copy

def tambah_item(target):
    target.append(99)

a = [[1, 2], {"k": 10}]
b = a
c = a.copy()
d = copy.deepcopy(a)
s = {1, 2, 3}
t = (1, 2)
tambah_item(a)
`,
    );

    expect(snap.ok).toBe(true);
    if (!snap.ok) return;

    const moduleFrame = snap.frames.find((f) => f.scopeName === "module");
    expect(moduleFrame).toBeDefined();

    const idOf = (name: string) => moduleFrame?.bindings.find((b) => b.name === name)?.objectId;
    const idA = idOf("a");
    const idB = idOf("b");
    const idC = idOf("c");
    const idD = idOf("d");

    expect(idA).toBeTruthy();
    expect(idB).toBe(idA);
    expect(idC).not.toBe(idA);
    expect(idD).not.toBe(idA);
    expect(idD).not.toBe(idC);

    const objA = snap.objects.find((o) => o.id === idA);
    const objC = snap.objects.find((o) => o.id === idC);
    const objD = snap.objects.find((o) => o.id === idD);
    expect(objA?.mutable).toBe(true);
    expect(objA?.aliasedBy).toEqual(expect.arrayContaining(["a", "b"]));

    // Shallow copy c shares inner child [1, 2] with a, whereas deepcopy d does not
    expect(objA?.children?.[0]?.objectId).toBe(objC?.children?.[0]?.objectId);
    expect(objA?.children?.[0]?.objectId).not.toBe(objD?.children?.[0]?.objectId);

    const tupleObj = snap.objects.find((o) => o.id === idOf("t"));
    expect(tupleObj?.typeName).toBe("tuple");
    expect(tupleObj?.mutable).toBe(false);

    const setObj = snap.objects.find((o) => o.id === idOf("s"));
    expect(setObj?.typeName).toBe("set");
    expect(setObj?.mutable).toBe(true);

    // Function frame captured with target aliasing a
    const fnFrame = snap.frames.find((f) => f.scopeName === "tambah_item");
    expect(fnFrame?.bindings.find((b) => b.name === "target")?.objectId).toBe(idA);

    // Alias group reported
    expect(snap.aliases.some((g) => g.objectId === idA && g.kind === "direct")).toBe(true);
    expect(snap.aliases.some((g) => g.kind === "nested")).toBe(true);
  });
});

describe("cycleF4 & previewStructureState", () => {
  it("cycles collection delimiters and constructors", () => {
    const step1 = cycleF4("items = [1, 2, 3]", 8);
    expect(step1).toEqual({
      code: "items = (1, 2, 3)",
      cursor: 8,
      changed: "collection",
    });

    const step2 = cycleF4(step1!.code, step1!.cursor);
    expect(step2).toEqual({
      code: "items = {1, 2, 3}",
      cursor: 8,
      changed: "collection",
    });

    const step3 = cycleF4(step2!.code, step2!.cursor);
    expect(step3).toEqual({
      code: "items = [1, 2, 3]",
      cursor: 8,
      changed: "collection",
    });

    const ctor1 = cycleF4("x = list(data)", 5);
    expect(ctor1?.code).toBe("x = tuple(data)");
    expect(ctor1?.changed).toBe("collection");

    const ctor2 = cycleF4(ctor1!.code, ctor1!.cursor);
    expect(ctor2?.code).toBe("x = set(data)");

    const ctor3 = cycleF4(ctor2!.code, ctor2!.cursor);
    expect(ctor3?.code).toBe("x = list(data)");
  });

  it("does not cycle indexing subscripts or dict literals", () => {
    expect(cycleF4('val = df["omzet"]', 8)).toBeNull();
    expect(cycleF4('d = {"a": 1}', 4)).toBeNull();
  });

  it("cycles == None -> is None -> is not None", () => {
    const r1 = cycleF4("if stok == None:", 9);
    expect(r1?.code).toBe("if stok is None:");
    expect(r1?.changed).toBe("null_check");

    const r2 = cycleF4(r1!.code, r1!.cursor);
    expect(r2?.code).toBe("if stok is not None:");
    expect(r2?.changed).toBe("null_check");

    const r3 = cycleF4(r2!.code, r2!.cursor);
    expect(r3?.code).toBe("if stok == None:");
    expect(r3?.changed).toBe("null_check");
  });

  it('cycles merge how="inner" -> "left" -> "right" -> "outer"', () => {
    const m1 = cycleF4('pd.merge(a, b, on="id", how="inner")', 29);
    expect(m1?.code).toBe('pd.merge(a, b, on="id", how="left")');
    expect(m1?.changed).toBe("merge_how");

    const m2 = cycleF4(m1!.code, m1!.cursor);
    expect(m2?.code).toBe('pd.merge(a, b, on="id", how="right")');

    const m3 = cycleF4(m2!.code, m2!.cursor);
    expect(m3?.code).toBe('pd.merge(a, b, on="id", how="outer")');

    const m4 = cycleF4(m3!.code, m3!.cursor);
    expect(m4?.code).toBe('pd.merge(a, b, on="id", how="inner")');
  });

  it("cycles sort direction reverse=False <-> True and ascending=True <-> False", () => {
    const s1 = cycleF4("sorted(rows, reverse=False)", 22);
    expect(s1?.code).toBe("sorted(rows, reverse=True)");
    expect(s1?.changed).toBe("sort_dir");

    const s2 = cycleF4(s1!.code, s1!.cursor);
    expect(s2?.code).toBe("sorted(rows, reverse=False)");

    const a1 = cycleF4("df.sort_values('omzet', ascending=True)", 30);
    expect(a1?.code).toBe("df.sort_values('omzet', ascending=False)");
    expect(a1?.changed).toBe("sort_dir");

    const a2 = cycleF4(a1!.code, a1!.cursor);
    expect(a2?.code).toBe("df.sort_values('omzet', ascending=True)");
  });

  it("returns null when cursor is inside a comment or non-target string literal", () => {
    expect(cycleF4("# items = [1, 2, 3]", 12)).toBeNull();
    expect(cycleF4('msg = "x == None"', 10)).toBeNull();
    expect(cycleF4("msg = f'list([1, 2])'", 10)).toBeNull();
    expect(cycleF4('note = "inner"', 10)).toBeNull();
  });

  it("builds structured live preview metadata without prose", () => {
    const mutList = previewStructureState("collection", "items = [1, 2]");
    expect(mutList).toMatchObject({
      kind: "mutability",
      collectionType: "list",
      mutable: true,
      ordered: true,
      uniqueElements: false,
      badgeKey: "mutability.list_mutable",
    });

    const mutTuple = previewStructureState("collection", "items = (1, 2)");
    expect(mutTuple).toMatchObject({
      kind: "mutability",
      collectionType: "tuple",
      mutable: false,
      badgeKey: "mutability.tuple_immutable",
    });

    const vennLeft = previewStructureState("merge_how", 'pd.merge(a, b, how="left")');
    expect(vennLeft).toEqual({
      kind: "venn",
      joinType: "left",
      regions: { leftOnly: true, intersection: true, rightOnly: false },
      badgeKey: "venn.left",
    });

    const nullCheck = previewStructureState("null_check", "if stok is not None:");
    expect(nullCheck).toEqual({
      kind: "null_check",
      mode: "is_not_none",
      pythonic: true,
      badgeKey: "null_check.is_not_none",
    });

    const sortDir = previewStructureState("sort_dir", "df.sort_values('x', ascending=False)");
    expect(sortDir).toEqual({
      kind: "sort_dir",
      param: "ascending",
      direction: "desc",
      badgeKey: "sort.desc",
    });

    const sliceState = previewStructureState("slice", "items[1:5:2]");
    expect(sliceState).toEqual({
      kind: "slice",
      start: 1,
      stop: 5,
      step: 2,
      reversed: false,
      badgeKey: "slice.step",
    });
  });
});
