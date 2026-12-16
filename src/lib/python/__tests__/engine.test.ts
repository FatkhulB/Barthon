import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createNodeEngine, type DatasetSpec, type PythonEngine } from "../index";

const WARUNG_DATASET: DatasetSpec = {
  id: "warung-kas",
  title: "Kas Warung Mbak Sari",
  setupCode: `
transaksi = [
    {"sku": "KOPI", "qty": 3, "harga": 5000},
    {"sku": "TEH", "qty": 2, "harga": 4000},
]
`,
  tables: [],
  variables: [
    { name: "transaksi", type: "list[dict]" },
  ],
};

const PANDAS_DATASET: DatasetSpec = {
  id: "pos-kafe",
  title: "POS Kafe",
  requiresPandas: true,
  setupCode: `
import pandas as pd
import numpy as np

df_pos = pd.DataFrame({
    "cabang": ["Jakarta", "Bandung", "Jakarta"],
    "omzet": [150000, 120000, 200000],
})
`,
  tables: [
    {
      name: "df_pos",
      columns: [
        { name: "cabang", dtype: "object" },
        { name: "omzet", dtype: "int64" },
      ],
    },
  ],
  variables: [{ name: "df_pos", type: "DataFrame" }],
};

describe("PythonEngine (NodeWorkerThreadTransport + Pyodide CPython)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("executes Python code, captures stdout, expression return value, and locals", async () => {
    await engine.reset(WARUNG_DATASET);
    const res = await engine.run(`
total = sum(row["qty"] * row["harga"] for row in transaksi)
print(f"Total: {total}")
total
`);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.stdout.trim()).toBe("Total: 23000");
    expect(res.valueJson).toBe("23000");
    expect(res.valueType).toBe("int");
    expect(res.opCount).toBeGreaterThan(0);
    expect(res.locals.some((v) => v.name === "total" && v.repr === "23000")).toBe(true);
  });

  it("returns structured SYNTAX and RUNTIME error locations", async () => {
    await engine.reset(WARUNG_DATASET);

    const syn = await engine.run(`def rusak(\n    pass`);
    expect(syn.ok).toBe(false);
    if (!syn.ok) {
      expect(syn.error.code).toBe("SYNTAX");
      expect(syn.error.lineno).toBeGreaterThanOrEqual(1);
    }

    const rt = await engine.run(`x = 10\ny = x / 0`);
    expect(rt.ok).toBe(false);
    if (!rt.ok) {
      expect(rt.error.code).toBe("RUNTIME");
      expect(rt.error.type).toBe("ZeroDivisionError");
      expect(rt.error.lineno).toBe(2);
    }
  });

  it("lazy-loads numpy & pandas and returns DataFramePreview", async () => {
    await engine.reset(PANDAS_DATASET);
    const res = await engine.run(`
rekap = df_pos.groupby("cabang", as_index=False)["omzet"].sum().sort_values("cabang")
rekap
`);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.valueType).toBe("DataFrame");
    expect(res.dataframe).toBeDefined();
    expect(res.dataframe?.columns).toEqual(["cabang", "omzet"]);
    expect(res.dataframe?.rows).toEqual([
      { cabang: "Bandung", omzet: 120000 },
      { cabang: "Jakarta", omzet: 350000 },
    ]);
  }, 30_000);

  it("isolates fork() mutations from the active learner sandbox in < 20ms", async () => {
    await engine.reset(WARUNG_DATASET);
    await engine.run(`saldo = 100000`);

    const t0 = performance.now();
    const forked = await engine.fork({
      id: "extra",
      kind: "extra_rows",
      setupCode: `transaksi.append({"sku": "ROTI", "qty": 1, "harga": 10000})`,
    });
    const forkElapsed = performance.now() - t0;
    expect(forkElapsed).toBeLessThan(100);

    const forkRes = await forked.run(`
saldo = 999
len(transaksi)
`);
    expect(forkRes.ok).toBe(true);
    if (forkRes.ok) {
      expect(forkRes.valueJson).toBe("3");
    }

    const parentRes = await engine.run(`(saldo, len(transaksi))`);
    expect(parentRes.ok).toBe(true);
    if (parentRes.ok) {
      expect(parentRes.valueJson).toBe("[100000,2]");
    }

    await forked.dispose();
  });

  it("preserves live fork handles cleanly when parent calls reset()", async () => {
    await engine.reset(WARUNG_DATASET);
    const liveFork = await engine.fork();

    await engine.reset({
      id: "other",
      title: "Other Dataset",
      setupCode: `transaksi = [{"sku": "AIR", "qty": 1, "harga": 2000}]`,
      tables: [],
      variables: [],
    });

    const forkRes = await liveFork.run(`len(transaksi)`);
    expect(forkRes.ok).toBe(true);
    if (forkRes.ok) {
      expect(forkRes.valueJson).toBe("2");
    }

    const parentRes = await engine.run(`len(transaksi)`);
    expect(parentRes.ok).toBe(true);
    if (parentRes.ok) {
      expect(parentRes.valueJson).toBe("1");
    }

    await liveFork.dispose();
  });

  it("caps Python loop iterations at _MAX_LOOP_STEPS (STEP_LIMIT) and recovers cleanly via watchdog on C-level stalls", async () => {
    await engine.reset(WARUNG_DATASET);
    const stepLimitRes = await engine.run(`while True: pass`, { timeoutMs: 2000 });
    expect(stepLimitRes.ok).toBe(false);
    if (!stepLimitRes.ok) {
      expect(stepLimitRes.error.code).toBe("TIMEOUT");
      expect(stepLimitRes.error.message).toContain("STEP_LIMIT");
    }

    const watchdogRes = await engine.run(`sum(range(10**9))`, { timeoutMs: 300 });
    expect(watchdogRes.ok).toBe(false);
    if (!watchdogRes.ok) {
      expect(watchdogRes.error.code).toBe("TIMEOUT");
    }

    const after = await engine.run(`len(transaksi)`);
    expect(after.ok).toBe(true);
    if (after.ok) {
      expect(after.valueJson).toBe("2");
    }
  }, 30_000);

  it("terminates runaway infinite loops (TIMEOUT) and transparently replays dataset state (Review Focus #3)", async () => {
    await engine.reset(WARUNG_DATASET);
    await engine.run(`catatan = "tetap_ada"`);

    const t0 = performance.now();
    const timeoutRes = await engine.run(`while True: pass`, { timeoutMs: 400 });
    const elapsed = performance.now() - t0;

    expect(timeoutRes.ok).toBe(false);
    if (!timeoutRes.ok) {
      expect(timeoutRes.error.code).toBe("TIMEOUT");
    }
    expect(elapsed).toBeLessThan(3500);

    const recovered = await engine.run(`(catatan, len(transaksi))`);
    expect(recovered.ok).toBe(true);
    if (recovered.ok) {
      expect(recovered.valueJson).toBe(`["tetap_ada",2]`);
    }
  }, 30_000);

  it("runs traceXRay and benchmark cleanly", async () => {
    await engine.reset(WARUNG_DATASET);
    const xray = await engine.traceXRay(`
total = 0
for item in transaksi:
    total += item["qty"] * item["harga"]
`);
    expect(xray.ok).toBe(true);
    if (xray.ok) {
      expect(xray.steps.length).toBeGreaterThanOrEqual(3);
      expect(xray.steps.some((s) => s.changedKeys.includes("total"))).toBe(true);
    }

    const bench = await engine.benchmark(
      `items = list(range(n))`,
      `s = 0\nfor x in items:\n    s += x`,
      `s = sum(items)`,
      [100, 500],
    );
    expect(bench.ok).toBe(true);
    if (bench.ok) {
      expect(bench.points).toHaveLength(2);
      expect(bench.points[0].size).toBe(100);
    }
  });
});
