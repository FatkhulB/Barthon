import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildAnalyticsPython,
  buildEtlPython,
  buildSensitivityGrid,
  createNodeEngine,
  exportJupyterNotebook,
  exportPythonScript,
  importPythonOrNotebook,
  MAX_NOTEBOOK_BYTES,
  MAX_NOTEBOOK_CELLS,
  MAX_SCRIPT_LENGTH,
  runAnalytics,
  runComplexityComparison,
  runEtlPipeline,
  runHeapLab,
  runStepDebugger,
  simulateMonth2Refresh,
  type AnalyticsConfig,
  type DatasetSpec,
  type EtlStep,
  type NotebookProject,
  type PythonEngine,
} from "../index";

const SALES_DATASET: DatasetSpec = {
  id: "lab-sales-fixture",
  title: "Penjualan Kafe",
  requiresPandas: true,
  setupCode: `
import pandas as pd

df_penjualan = pd.DataFrame({
    "id": [1, 2, 3, 4, 5],
    "cabang": ["Jakarta", "Jakarta", "Jakarta", "Bandung", "Bandung"],
    "kategori": ["Kopi", "Kopi", "Teh", "Kopi", "Teh"],
    "produk": ["Arabika", "Robusta", "Matcha", "Arabika", "Oolong"],
    "omzet": [100000, 50000, 50000, 150000, 50000],
})
`,
  tables: [
    {
      name: "df_penjualan",
      columns: [
        { name: "id", dtype: "int64" },
        { name: "cabang", dtype: "object" },
        { name: "kategori", dtype: "object" },
        { name: "produk", dtype: "object" },
        { name: "omzet", dtype: "int64" },
      ],
    },
  ],
  variables: [{ name: "df_penjualan", type: "DataFrame" }],
};

const ETL_DATASET: DatasetSpec = {
  id: "lab-etl-fixture",
  title: "POS Kotor Bulan 1",
  requiresPandas: true,
  setupCode: `
import pandas as pd

df_raw_pos = pd.DataFrame({
    "cabang": ["  Jakarta ", None, "  Jakarta ", "  Bandung "],
    "produk_qty": ["Arabika|2", "Robusta|1", "Arabika|2", "Matcha|3"],
    "omzet": ["150000", "100000", "150000", "N/A"],
})

df_cabang_meta = pd.DataFrame({
    "cabang": ["Jakarta", "Bandung", "Surabaya"],
    "regional": ["Jawa Barat & DKI", "Jawa Barat & DKI", "Jawa Timur"],
})
`,
  tables: [
    {
      name: "df_raw_pos",
      columns: [
        { name: "cabang", dtype: "object" },
        { name: "produk_qty", dtype: "object" },
        { name: "omzet", dtype: "object" },
      ],
    },
    {
      name: "df_cabang_meta",
      columns: [
        { name: "cabang", dtype: "object" },
        { name: "regional", dtype: "object" },
      ],
    },
  ],
  variables: [
    { name: "df_raw_pos", type: "DataFrame" },
    { name: "df_cabang_meta", type: "DataFrame" },
  ],
};

describe("Task 5 Python Lab Simulators & .py/.ipynb Pipeline", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  describe("DataFrame Analytics Lab (groupby / pivot_table / showAs)", () => {
    it("computes sum, count, avg, min, max, count_distinct, filters, and showAs (pct_of_total sums to 100, pct_of_row, running_total, rank)", async () => {
      await engine.reset(SALES_DATASET);

      const aggCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang"],
        values: [
          { fn: "sum", column: "omzet", alias: "total_omzet" },
          { fn: "count", column: "id", alias: "jml_transaksi" },
          { fn: "avg", column: "omzet", alias: "rata_omzet" },
          { fn: "min", column: "omzet", alias: "min_omzet" },
          { fn: "max", column: "omzet", alias: "max_omzet" },
          { fn: "count_distinct", column: "produk", alias: "produk_unik" },
        ],
        filters: [],
      };

      const aggRes = await runAnalytics(engine, aggCfg);
      expect(aggRes.ok).toBe(true);
      if (!aggRes.ok || !aggRes.dataframe) return;

      const byCabang = Object.fromEntries(
        aggRes.dataframe.rows.map((r) => [String(r.cabang), r]),
      );
      expect(byCabang.Jakarta.total_omzet).toBe(200000);
      expect(byCabang.Jakarta.jml_transaksi).toBe(3);
      expect(byCabang.Jakarta.min_omzet).toBe(50000);
      expect(byCabang.Jakarta.max_omzet).toBe(100000);
      expect(byCabang.Jakarta.produk_unik).toBe(3);
      expect(byCabang.Bandung.total_omzet).toBe(200000);
      expect(byCabang.Bandung.jml_transaksi).toBe(2);
      expect(Number(byCabang.Bandung.rata_omzet)).toBeCloseTo(100000, 5);
      expect(byCabang.Bandung.produk_unik).toBe(2);

      const pctCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang"],
        values: [
          {
            fn: "sum",
            column: "omzet",
            alias: "share_pct",
            showAs: "pct_of_total",
          },
        ],
        filters: [{ column: "kategori", op: "in", value: ["Kopi", "Teh"] }],
      };
      const pctRes = await runAnalytics(engine, pctCfg);
      expect(pctRes.ok).toBe(true);
      if (!pctRes.ok || !pctRes.dataframe) return;
      const pctSum = pctRes.dataframe.rows.reduce(
        (acc, r) => acc + Number(r.share_pct),
        0,
      );
      expect(pctSum).toBeCloseTo(100, 5);

      const pctRowCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang", "kategori"],
        values: [
          {
            fn: "sum",
            column: "omzet",
            alias: "row_share_pct",
            showAs: "pct_of_row",
          },
        ],
        filters: [],
      };
      const pctRowRes = await runAnalytics(engine, pctRowCfg);
      expect(pctRowRes.ok).toBe(true);
      if (!pctRowRes.ok || !pctRowRes.dataframe) return;
      const jktSum = pctRowRes.dataframe.rows
        .filter((r) => r.cabang === "Jakarta")
        .reduce((acc, r) => acc + Number(r.row_share_pct), 0);
      expect(jktSum).toBeCloseTo(100, 5);

      const runningCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang"],
        values: [
          {
            fn: "sum",
            column: "omzet",
            alias: "kumulatif",
            showAs: "running_total",
          },
          { fn: "sum", column: "omzet", alias: "peringkat", showAs: "rank" },
        ],
        filters: [{ column: "omzet", op: ">", value: 0 }],
      };
      const runningRes = await runAnalytics(engine, runningCfg);
      expect(runningRes.ok).toBe(true);
      if (!runningRes.ok || !runningRes.dataframe) return;
      expect(runningRes.dataframe.rows.map((r) => Number(r.kumulatif))).toEqual([
        200000,
        400000,
      ]);
      expect(runningRes.dataframe.rows[0].peringkat).toBe(1);
    }, 30_000);

    it("generates pd.pivot_table Python when columns are set and computes accurate pivot values", async () => {
      await engine.reset(SALES_DATASET);

      const pivotCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang"],
        columns: ["kategori"],
        values: [{ fn: "sum", column: "omzet", alias: "omzet" }],
        filters: [],
      };

      const pyCode = buildAnalyticsPython(pivotCfg);
      expect(pyCode).toContain("pivot_table");

      const pivotRes = await runAnalytics(engine, pivotCfg);
      expect(pivotRes.ok).toBe(true);
      if (!pivotRes.ok || !pivotRes.dataframe) return;

      const byCabang = Object.fromEntries(
        pivotRes.dataframe.rows.map((r) => [String(r.cabang), r]),
      );
      expect(byCabang.Jakarta.omzet__Kopi).toBe(150000);
      expect(byCabang.Jakarta.omzet__Teh).toBe(50000);
      expect(byCabang.Bandung.omzet__Kopi).toBe(150000);
      expect(byCabang.Bandung.omzet__Teh).toBe(50000);

      const pivotPctCfg: AnalyticsConfig = {
        sourceVar: "df_penjualan",
        rows: ["cabang"],
        columns: ["kategori"],
        values: [
          { fn: "sum", column: "omzet", alias: "omzet", showAs: "pct_of_total" },
        ],
        filters: [],
      };
      const pivotPctRes = await runAnalytics(engine, pivotPctCfg);
      expect(pivotPctRes.ok).toBe(true);
      if (!pivotPctRes.ok || !pivotPctRes.dataframe) return;
      const grandPct = pivotPctRes.dataframe.rows.reduce(
        (acc, r) => acc + Number(r.omzet__Kopi) + Number(r.omzet__Teh),
        0,
      );
      expect(grandPct).toBeCloseTo(100, 5);

      // Pivot pct_of_total must remain valid when a bucket cell evaluates to NaN
      await engine.run(`
df_pivot_nan = pd.DataFrame({
    "cabang": ["Jakarta", "Jakarta", "Bandung"],
    "kategori": ["Kopi", "Teh", "Kopi"],
    "omzet": [100.0, float("nan"), 300.0],
})
`);
      const nanPivotRes = await runAnalytics(engine, {
        sourceVar: "df_pivot_nan",
        rows: ["cabang"],
        columns: ["kategori"],
        values: [
          { fn: "avg", column: "omzet", alias: "rata", showAs: "pct_of_total" },
        ],
        filters: [],
      });
      expect(nanPivotRes.ok).toBe(true);
      if (nanPivotRes.ok && nanPivotRes.dataframe) {
        const nanSum = nanPivotRes.dataframe.rows.reduce(
          (acc, r) =>
            acc + Number(r.rata__Kopi ?? 0) + Number(r.rata__Teh ?? 0),
          0,
        );
        expect(nanSum).toBeCloseTo(100, 5);
      }
    });
  });

  describe("Visual Python ETL Lab (Chained Functions, Time-Travel, Month-2 Refresh)", () => {
    it("compiles all ETL steps, supports upToStep time-travel, and reuses exact pipeline on Month-2 refresh", async () => {
      await engine.reset(ETL_DATASET);

      const steps: EtlStep[] = [
        { type: "strip_whitespace", columns: ["cabang", "produk_qty", "omzet"] },
        { type: "fill_missing", column: "cabang", strategy: "ffill" },
        { type: "drop_duplicates", subset: ["cabang", "produk_qty", "omzet"] },
        { type: "replace_values", column: "omzet", find: "N/A", replace: "0" },
        {
          type: "cast_types",
          casts: [{ column: "omzet", dtype: "int", errors: "coerce" }],
        },
        { type: "filter_rows", column: "omzet", op: ">", value: 0 },
        {
          type: "split_column",
          column: "produk_qty",
          delimiter: "|",
          into: ["produk", "qty"],
        },
        {
          type: "merge_lookup",
          rightVar: "df_cabang_meta",
          on: "cabang",
          how: "left",
        },
        {
          type: "groupby_agg",
          groupBy: ["cabang", "regional"],
          aggregates: [{ fn: "sum", column: "omzet", alias: "total_omzet" }],
        },
        { type: "sort_values", by: [{ column: "cabang", dir: "asc" }] },
      ];

      const built = buildEtlPython("df_raw_pos", steps);
      expect(built.stepFunctions).toHaveLength(steps.length);
      expect(built.code).toContain("def step_1_strip_whitespace");

      const atStep0 = await runEtlPipeline(engine, "df_raw_pos", steps, {
        upToStep: 0,
      });
      expect(atStep0.ok).toBe(true);
      if (atStep0.ok && atStep0.dataframe) {
        expect(atStep0.dataframe.rows).toHaveLength(4);
      }

      const atStep3 = await runEtlPipeline(engine, "df_raw_pos", steps, {
        upToStep: 3,
      });
      expect(atStep3.ok).toBe(true);
      if (atStep3.ok && atStep3.dataframe) {
        expect(atStep3.dataframe.rows).toHaveLength(3);
        expect(atStep3.dataframe.rows[0].cabang).toBe("Jakarta");
        expect(atStep3.dataframe.rows[1].cabang).toBe("Jakarta");
      }

      const month1Final = await runEtlPipeline(engine, "df_raw_pos", steps);
      expect(month1Final.ok).toBe(true);
      if (month1Final.ok && month1Final.dataframe) {
        expect(month1Final.dataframe.rows).toEqual([
          {
            cabang: "Jakarta",
            regional: "Jawa Barat & DKI",
            total_omzet: 250000,
          },
        ]);
      }

      const month2Setup = `
df_raw_pos = pd.DataFrame({
    "cabang": ["  Surabaya ", None, "  Bandung "],
    "produk_qty": ["Kopi Tubruk|4", "Teh Tarik|2", "Arabika|1"],
    "omzet": ["200000", "80000", "90000"],
})
`;
      const month2Final = await simulateMonth2Refresh(
        engine,
        "df_raw_pos",
        steps,
        month2Setup,
      );
      expect(month2Final.ok).toBe(true);
      if (month2Final.ok && month2Final.dataframe) {
        expect(month2Final.dataframe.rows).toEqual([
          {
            cabang: "Bandung",
            regional: "Jawa Barat & DKI",
            total_omzet: 90000,
          },
          {
            cabang: "Surabaya",
            regional: "Jawa Timur",
            total_omzet: 280000,
          },
        ]);
      }

      // Parent Month-1 DataFrame remains untouched after Month-2 simulation
      const parentCheck = await engine.run(`len(df_raw_pos)`);
      expect(parentCheck.ok).toBe(true);
      if (parentCheck.ok) {
        expect(parentCheck.valueJson).toBe("4");
      }

      const blockedRefresh = await simulateMonth2Refresh(
        engine,
        "df_raw_pos",
        steps,
        `import subprocess\nsubprocess.run(["ls"])`,
      );
      expect(blockedRefresh.ok).toBe(false);
      if (!blockedRefresh.ok) {
        expect(blockedRefresh.error.code).toBe("BLOCKED");
      }
    });

    it("supports melt_unpivot cleanly in pandas", async () => {
      await engine.reset({
        id: "lab-melt-fixture",
        title: "Kuartal",
        requiresPandas: true,
        setupCode: `
import pandas as pd
df_kuartal = pd.DataFrame({
    "cabang": ["Jakarta", "Bandung"],
    "q1": [100, 80],
    "q2": [150, 120],
})
`,
        tables: [],
        variables: [{ name: "df_kuartal", type: "DataFrame" }],
      });

      const meltSteps: EtlStep[] = [
        {
          type: "melt_unpivot",
          idVars: ["cabang"],
          valueVars: ["q1", "q2"],
          varName: "periode",
          valueName: "nilai",
        },
        {
          type: "sort_values",
          by: [
            { column: "cabang", dir: "asc" },
            { column: "periode", dir: "asc" },
          ],
        },
      ];

      const res = await runEtlPipeline(engine, "df_kuartal", meltSteps);
      expect(res.ok).toBe(true);
      if (!res.ok || !res.dataframe) return;
      expect(res.dataframe.rows).toEqual([
        { cabang: "Bandung", periode: "q1", nilai: 80 },
        { cabang: "Bandung", periode: "q2", nilai: 120 },
        { cabang: "Jakarta", periode: "q1", nilai: 100 },
        { cabang: "Jakarta", periode: "q2", nilai: 150 },
      ]);
    });

    it("supports groupby_agg with count on '*' when groupBy is non-empty", async () => {
      await engine.reset(SALES_DATASET);

      const res = await runEtlPipeline(engine, "df_penjualan", [
        {
          type: "groupby_agg",
          groupBy: ["cabang"],
          aggregates: [
            { fn: "count", column: "*", alias: "jml_baris" },
            { fn: "sum", column: "omzet", alias: "total_omzet" },
          ],
        },
        { type: "sort_values", by: [{ column: "cabang", dir: "asc" }] },
      ]);

      expect(res.ok).toBe(true);
      if (!res.ok || !res.dataframe) return;
      expect(res.dataframe.rows).toEqual([
        { cabang: "Bandung", jml_baris: 2, total_omzet: 200000 },
        { cabang: "Jakarta", jml_baris: 3, total_omzet: 200000 },
      ]);
    });
  });

  describe("Engine Lab (Heap Aliasing, Step Debugger, Big-O Comparison, 2D Sensitivity Grid)", () => {
    it("runs runHeapLab distinguishing aliasing vs copy/deepcopy", async () => {
      await engine.reset(SALES_DATASET);

      const heapRes = await runHeapLab(
        engine,
        `
import copy
a = [[1, 2], {"k": 10}]
b = a
c = a.copy()
d = copy.deepcopy(a)
`,
      );
      expect(heapRes.ok).toBe(true);
      if (!heapRes.ok) return;

      const modFrame = heapRes.frames.find((f) => f.scopeName === "module");
      const idOf = (name: string) =>
        modFrame?.bindings.find((bind) => bind.name === name)?.objectId;

      expect(idOf("a")).toBeTruthy();
      expect(idOf("b")).toBe(idOf("a"));
      expect(idOf("c")).not.toBe(idOf("a"));
      expect(idOf("d")).not.toBe(idOf("a"));
      expect(heapRes.hasDirectAlias).toBe(true);
      expect(heapRes.hasNestedAlias).toBe(true);
    });

    it("runs runStepDebugger capturing execution steps and exception line", async () => {
      const okDebug = await runStepDebugger(
        engine,
        `
total = 0
for i in [1, 2, 3]:
    total += i
`,
      );
      expect(okDebug.ok).toBe(true);
      if (okDebug.ok) {
        expect(okDebug.steps.some((s) => s.changedKeys.includes("total"))).toBe(
          true,
        );
      }

      const caughtDebug = await runStepDebugger(
        engine,
        `
x = 10
try:
    y = x / 0
except ZeroDivisionError:
    y = 0
`,
      );
      expect(caughtDebug.ok).toBe(true);
      if (caughtDebug.ok) {
        expect(caughtDebug.exceptionLines).toContain(4);
      }

      const uncaughtDebug = await runStepDebugger(
        engine,
        `a = 10\nb = 0\nc = a / b`,
      );
      expect(uncaughtDebug.ok).toBe(false);
      if (!uncaughtDebug.ok) {
        expect(uncaughtDebug.error.type).toBe("ZeroDivisionError");
        expect(uncaughtDebug.exceptionLine).toBe(3);
      }
    });

    it("runs runComplexityComparison proving O(n^2) grows super-linearly vs O(n)", async () => {
      const cmp = await runComplexityComparison(
        engine,
        `items = list(range(n))`,
        `
dups = 0
for i in range(len(items)):
    for j in range(i + 1, len(items)):
        if items[i] == items[j]:
            dups += 1
`,
        `
seen = set()
dups = 0
for x in items:
    if x in seen:
        dups += 1
    seen.add(x)
`,
        [80, 400, 1200],
      );

      expect(cmp.ok).toBe(true);
      if (!cmp.ok) return;
      expect(cmp.points).toHaveLength(3);
      expect(cmp.slowGrowthRatio).toBeGreaterThan(cmp.sizeRatio * 1.5);
      expect(cmp.isSlowSuperLinear).toBe(true);
      expect(cmp.lastPointSpeedup).toBeGreaterThan(1);
    }, 30_000);

    it("runs buildSensitivityGrid producing a 2D financial what-if matrix via numpy", async () => {
      const grid = await buildSensitivityGrid(engine, {
        rowParam: "rate",
        colParam: "tenor",
        rowValues: [0.06, 0.12],
        colValues: [12, 24],
        constants: { principal: 120_000_000 },
        formulaExpr:
          "(principal * (rate / 12.0)) / (1.0 - (1.0 + rate / 12.0) ** (-tenor))",
      });

      expect(grid.ok).toBe(true);
      if (!grid.ok) return;
      expect(grid.matrix).toHaveLength(2);
      expect(grid.matrix[0]).toHaveLength(2);
      expect(grid.cells).toHaveLength(4);
      // Higher interest rate (12% vs 6%) yields higher monthly payment at same tenor
      expect(Number(grid.matrix[1][0])).toBeGreaterThan(Number(grid.matrix[0][0]));
      // Longer tenor (24 vs 12) yields lower monthly payment at same rate
      expect(Number(grid.matrix[0][1])).toBeLessThan(Number(grid.matrix[0][0]));

      // Non-finite cells (e.g., division by zero) serialize cleanly as null without crashing JSON
      const divZeroGrid = await buildSensitivityGrid(engine, {
        rowParam: "x",
        colParam: "y",
        rowValues: [0, 2],
        colValues: [1, 4],
        formulaExpr: "y / x",
      });
      expect(divZeroGrid.ok).toBe(true);
      if (divZeroGrid.ok) {
        expect(divZeroGrid.matrix[0]).toEqual([null, null]);
        expect(divZeroGrid.matrix[1]).toEqual([0.5, 2]);
        expect(divZeroGrid.min).toBe(0.5);
        expect(divZeroGrid.max).toBe(2);
      }
    });
  });

  describe(".py & .ipynb Notebook Bundle Pipeline", () => {
    const sampleProject: NotebookProject = {
      title: "Rekap Penjualan Harian",
      description: "Analisis transaksi kafe dengan pandas",
      cells: [
        { kind: "markdown", source: "# Rekap Penjualan\nHitung total omzet." },
        {
          kind: "code",
          source: 'import pandas as pd\ndf = pd.DataFrame({"omzet": [10000, 20000]})\ntotal = int(df["omzet"].sum())',
        },
        { kind: "markdown", source: "## Validasi" },
        { kind: "code", source: "print(total)" },
      ],
    };

    it("round-trips both .py script and nbformat v4.5 .ipynb JSON", async () => {
      const pyScript = exportPythonScript(sampleProject);
      expect(pyScript).toContain("# %%");
      expect(pyScript).toContain("import pandas as pd");

      const pyAnalyze = await engine.analyze(pyScript);
      expect(pyAnalyze.allowed).toBe(true);
      expect(pyAnalyze.shape.parseFailed).toBe(false);

      const pyImported = await importPythonOrNotebook(pyScript, "rekap.py", engine);
      expect(pyImported.ok).toBe(true);
      if (pyImported.ok) {
        expect(pyImported.project.title).toBe(sampleProject.title);
        expect(pyImported.project.cells).toEqual(sampleProject.cells);
      }

      const ipynbRaw = exportJupyterNotebook(sampleProject);
      const parsed = JSON.parse(ipynbRaw) as {
        nbformat: number;
        nbformat_minor: number;
        cells: Array<{ cell_type: string }>;
      };
      expect(parsed.nbformat).toBe(4);
      expect(parsed.nbformat_minor).toBe(5);
      expect(parsed.cells).toHaveLength(4);
      expect(parsed.cells[0].cell_type).toBe("markdown");
      expect(parsed.cells[1].cell_type).toBe("code");

      const ipynbImported = await importPythonOrNotebook(ipynbRaw, "rekap.ipynb", engine);
      expect(ipynbImported.ok).toBe(true);
      if (ipynbImported.ok) {
        expect(ipynbImported.project.title).toBe(sampleProject.title);
        expect(ipynbImported.project.cells).toEqual(sampleProject.cells);
      }
    });

    it("rejects > 2 MB, > MAX_SCRIPT_LENGTH cell, > 200 cells, invalid JSON, and blocked AST primitives via engine.analyze()", async () => {
      const tooBig = "# " + "x".repeat(MAX_NOTEBOOK_BYTES + 100);
      expect(await importPythonOrNotebook(tooBig, "huge.py", engine)).toMatchObject({
        ok: false,
        code: "TOO_LARGE",
      });

      const longCell = `x = "${"a".repeat(MAX_SCRIPT_LENGTH + 10)}"`;
      expect(await importPythonOrNotebook(longCell, "long-cell.py", engine)).toMatchObject({
        ok: false,
        code: "CELL_TOO_LARGE",
      });

      const manyCellsNotebook = JSON.stringify({
        nbformat: 4,
        nbformat_minor: 5,
        metadata: {},
        cells: Array.from({ length: MAX_NOTEBOOK_CELLS + 1 }, () => ({
          cell_type: "code",
          metadata: {},
          execution_count: null,
          outputs: [],
          source: ["x = 1"],
        })),
      });
      expect(
        await importPythonOrNotebook(manyCellsNotebook, "many.ipynb", engine),
      ).toMatchObject({
        ok: false,
        code: "TOO_MANY_CELLS",
      });

      expect(
        await importPythonOrNotebook("{not-valid-json", "broken.ipynb", engine),
      ).toMatchObject({
        ok: false,
        code: "INVALID_NOTEBOOK",
      });

      for (const hostile of [
        `import subprocess\nsubprocess.run(["id"])`,
        `import os as o\no.system("ls")`,
        `from os import *\nsystem("ls")`,
        `import os\nos.path.os.system("ls")`,
        `import io\nio.open("/etc/passwd")`,
        `open("/etc/passwd").read()`,
        `getattr((), "__subclasses__")`,
        `().__class__`,
        `import operator\noperator.attrgetter("__class__")(1)`,
      ]) {
        expect(
          await importPythonOrNotebook(hostile, "evil.py", engine),
        ).toMatchObject({
          ok: false,
          code: "BLOCKED",
        });

        const ipynbHostile = JSON.stringify({
          nbformat: 4,
          nbformat_minor: 5,
          metadata: {},
          cells: [
            {
              cell_type: "code",
              metadata: {},
              execution_count: null,
              outputs: [],
              source: [hostile],
            },
          ],
        });
        expect(
          await importPythonOrNotebook(ipynbHostile, "evil.ipynb", engine),
        ).toMatchObject({
          ok: false,
          code: "BLOCKED",
        });
      }

      expect(
        await importPythonOrNotebook(
          `# catatan: jangan import subprocess\nx = "from os import system"\nprint(x)`,
          "safe-comment.py",
          engine,
        ),
      ).toMatchObject({
        ok: true,
      });
    }, 30_000);
  });
});
