import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  buildSeedMutations,
  createNodeEngine,
  gradeSubmission,
  hashSeed,
  mulberry32,
  type DatasetSpec,
  type GradingSpec,
  type PythonEngine,
  type SeedKind,
} from "../index";

const WARUNG_DATASET: DatasetSpec = {
  id: "warung-grader",
  title: "Kas Warung Mbak Sari",
  setupCode: `
transaksi = [
    {"sku": "KOPI", "kategori": "Minuman", "qty": 3, "harga": 5000, "catatan": "pagi"},
    {"sku": "TEH", "kategori": "Minuman", "qty": 2, "harga": 4000, "catatan": "siang"},
    {"sku": "ROTI", "kategori": "Makanan", "qty": 1, "harga": 12000, "catatan": "sore"},
]
`,
  tables: [],
  variables: [{ name: "transaksi", type: "list[dict]" }],
};

const PANDAS_SALES_DATASET: DatasetSpec = {
  id: "pos-pandas-grader",
  title: "POS Multi-Cabang",
  requiresPandas: true,
  setupCode: `
import pandas as pd
import numpy as np

df_sales = pd.DataFrame({
    "cabang": ["Jakarta", "Bandung", "Jakarta"],
    "produk": ["Kopi", "Teh", "Roti"],
    "omzet": [150000, 120000, 200000],
    "diskon": [10000.0, 5000.0, 15000.0],
})
`,
  tables: [
    {
      name: "df_sales",
      columns: [
        { name: "cabang", dtype: "object", nullable: false },
        { name: "produk", dtype: "object", nullable: false },
        { name: "omzet", dtype: "int64", nullable: false },
        { name: "diskon", dtype: "float64", nullable: true },
      ],
    },
  ],
  variables: [{ name: "df_sales", type: "DataFrame" }],
};

const FANOUT_PANDAS_DATASET: DatasetSpec = {
  id: "fanout-pandas-grader",
  title: "Pelanggan 1:N:M",
  requiresPandas: true,
  setupCode: `
import pandas as pd

df_pelanggan = pd.DataFrame({
    "id": [1, 2],
    "nama": ["Budi", "Sari"],
})
df_pesanan = pd.DataFrame({
    "id": [10, 20],
    "pelanggan_id": [1, 2],
    "nilai": [100000, 200000],
})
df_pembayaran = pd.DataFrame({
    "id": [100, 200],
    "pelanggan_id": [1, 2],
    "nominal": [80000, 150000],
})
`,
  tables: [
    {
      name: "df_pelanggan",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "nama", dtype: "object", nullable: false },
      ],
    },
    {
      name: "df_pesanan",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "pelanggan_id", dtype: "int64", nullable: false },
        { name: "nilai", dtype: "int64", nullable: false },
      ],
    },
    {
      name: "df_pembayaran",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "pelanggan_id", dtype: "int64", nullable: false },
        { name: "nominal", dtype: "int64", nullable: false },
      ],
    },
  ],
  variables: [
    { name: "df_pelanggan", type: "DataFrame" },
    { name: "df_pesanan", type: "DataFrame" },
    { name: "df_pembayaran", type: "DataFrame" },
  ],
};

const EMPTY_DATASET: DatasetSpec = {
  id: "empty-fixture",
  title: "Pure Functions",
  setupCode: ``,
  tables: [],
  variables: [],
};

describe("seeded-mutation determinism & all SeedKinds", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("produces deterministic mulberry32 sequences and SeedMutation[] across all 8 SeedKinds", () => {
    const h1 = hashSeed("barthon-alpha");
    const h2 = hashSeed("barthon-beta");
    expect(h1).not.toBe(h2);

    const r1 = mulberry32(h1);
    const r2 = mulberry32(h1);
    const seq1 = [r1(), r1(), r1(), r1(), r1()];
    const seq2 = [r2(), r2(), r2(), r2(), r2()];
    expect(seq1).toEqual(seq2);
    for (const v of seq1) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }

    const allKinds: SeedKind[] = [
      "extra_rows",
      "none_nan",
      "duplicate_keys",
      "dirty_text",
      "empty_input",
      "shuffle_order",
      "fanout",
      "extreme_outlier",
    ];
    const mA = buildSeedMutations(WARUNG_DATASET, allKinds, "seed-2026");
    const mB = buildSeedMutations(WARUNG_DATASET, allKinds, "seed-2026");
    const mC = buildSeedMutations(WARUNG_DATASET, allKinds, "seed-other");

    expect(mA).toEqual(mB);
    expect(mA).toHaveLength(allKinds.length);
    expect(mA.map((m) => m.kind)).toEqual(allKinds);
    expect(mA).not.toEqual(mC);
  });

  it("executes all 8 SeedKinds cleanly on both list[dict] and pandas DataFrame datasets", async () => {
    const allKinds: SeedKind[] = [
      "extra_rows",
      "none_nan",
      "duplicate_keys",
      "dirty_text",
      "empty_input",
      "shuffle_order",
      "fanout",
      "extreme_outlier",
    ];

    await engine.reset(WARUNG_DATASET);
    for (const m of buildSeedMutations(WARUNG_DATASET, allKinds, "run-list")) {
      const fork = await engine.fork(m);
      try {
        const res = await fork.run("len(transaksi)");
        expect(res.ok).toBe(true);
      } finally {
        await fork.dispose();
      }
    }

    await engine.reset(PANDAS_SALES_DATASET);
    for (const m of buildSeedMutations(PANDAS_SALES_DATASET, allKinds, "run-df")) {
      const fork = await engine.fork(m);
      try {
        const res = await fork.run("len(df_sales)");
        expect(res.ok).toBe(true);
      } finally {
        await fork.dispose();
      }
    }
  });
});

describe("gradeSubmission 5-dimension Python grader (D1-D5)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("D1 & D2: referenceCode scores ★3 across variable target; hardcoded result fails D1 and D2", async () => {
    await engine.reset(WARUNG_DATASET);
    await engine.run(`learner_sentinel = "AMAN"`);

    const spec: GradingSpec = {
      referenceCode: `total_omzet = sum((r.get("qty") or 0) * (r.get("harga") or 0) for r in transaksi)`,
      checkTarget: { kind: "variable", name: "total_omzet" },
      expectedOrderMatters: false,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "none_nan", "empty_input", "extreme_outlier"],
    };

    const refReport = await gradeSubmission(spec, spec.referenceCode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d1-var",
      attempt: { hintStage: 0, durationMs: 1200, attempts: 1 },
    });
    expect(refReport.stars).toBe(3);
    expect(refReport.dims.D1.passed).toBe(true);
    expect(refReport.dims.D2.passed).toBe(true);
    expect(refReport.dims.D3.passed).toBe(true);
    expect(refReport.dims.D4.passed).toBe(true);
    expect(refReport.dims.D5.passed).toBe(true);

    // Hardcoded visible total (3*5000 + 2*4000 + 1*12000 = 35000)
    const hardcodeReport = await gradeSubmission(spec, `total_omzet = 35000`, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d1-var",
      attempt: { hintStage: 0, durationMs: 300, attempts: 1 },
    });
    expect(hardcodeReport.stars).toBe(0);
    expect(hardcodeReport.dims.D1.passed).toBe(false);
    expect(hardcodeReport.dims.D2.passed).toBe(false);
    expect(hardcodeReport.dims.D2.diagnostics.some((d) => d.code === "D2_ONLY_CONSTANTS_HARDCODE")).toBe(true);

    // Parent learner sandbox must remain untouched
    const after = await engine.run(`(learner_sentinel, len(transaksi))`);
    expect(after.ok).toBe(true);
    if (after.ok) {
      expect(after.valueJson).toBe(`["AMAN",3]`);
    }
  });

  it("D1: supports callable(testCalls), stdout, and stateChecks targets", async () => {
    await engine.reset(EMPTY_DATASET);

    const callableSpec: GradingSpec = {
      referenceCode: `
def hitung_rata(angka):
    if not angka:
        return 0.0
    return sum(angka) / len(angka)
`,
      checkTarget: {
        kind: "callable",
        name: "hitung_rata",
        testCalls: [[[10, 20, 30]], [[1, 2]], [[]]],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const callableOk = await gradeSubmission(callableSpec, callableSpec.referenceCode, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "callable-1",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(callableOk.stars).toBe(3);

    const hardcodedCallable = await gradeSubmission(
      callableSpec,
      `
def hitung_rata(angka):
    return 20.0
`,
      {
        engine,
        dataset: EMPTY_DATASET,
        seed: "callable-1",
        attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
      },
    );
    expect(hardcodedCallable.dims.D1.passed).toBe(false);

    await engine.reset(WARUNG_DATASET);
    const stdoutSpec: GradingSpec = {
      referenceCode: `
for r in transaksi:
    print(f"{r['sku']}:{r['qty']}")
`,
      checkTarget: { kind: "stdout" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:print"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
    };
    const stdoutOk = await gradeSubmission(stdoutSpec, stdoutSpec.referenceCode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "stdout-1",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(stdoutOk.stars).toBe(3);

    const stateSpec: GradingSpec = {
      referenceCode: `transaksi.append({"sku": "AIR", "kategori": "Minuman", "qty": 2, "harga": 3000, "catatan": "malam"})`,
      checkTarget: { kind: "stdout" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:append"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
      mustPreserveInputs: false,
      stateChecks: [
        { expr: "len(transaksi)", expect: 4 },
        { expr: 'transaksi[-1]["sku"]', expect: "AIR" },
      ],
    };
    const stateOk = await gradeSubmission(stateSpec, stateSpec.referenceCode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "state-1",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(stateOk.stars).toBe(3);

    const returnSpec: GradingSpec = {
      referenceCode: `sum(r["qty"] * r["harga"] for r in transaksi)`,
      checkTarget: { kind: "return" },
      expectedOrderMatters: false,
      requiredConstructs: ["call:sum"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
    };
    const returnOk = await gradeSubmission(returnSpec, returnSpec.referenceCode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "return-1",
      attempt: { hintStage: 0, durationMs: 300, attempts: 1 },
    });
    expect(returnOk.stars).toBe(3);
  });

  it("D1: DataFrame equality handles NaN==NaN, int64/float64 equivalence, 1e-6 tol, and unordered vs ordered", async () => {
    await engine.reset(PANDAS_SALES_DATASET);

    const dfSpec: GradingSpec = {
      referenceCode: `
hasil_df = df_sales.groupby("cabang", as_index=False)["omzet"].sum()
hasil_df["rasio"] = hasil_df["omzet"] / 1000000.0
hasil_df
`,
      checkTarget: { kind: "dataframe", name: "hasil_df" },
      expectedOrderMatters: false,
      requiredConstructs: ["call:groupby"],
      forbiddenConstructs: ["usesIterrows"],
      hiddenSeeds: ["extra_rows", "none_nan"],
    };

    const refDfReport = await gradeSubmission(dfSpec, dfSpec.referenceCode, {
      engine,
      dataset: PANDAS_SALES_DATASET,
      seed: "df-1",
      attempt: { hintStage: 0, durationMs: 800, attempts: 1 },
    });
    expect(refDfReport.stars).toBe(3);

    // Different order, float64 vs int64 on omzet, and within 1e-6 tolerance on rasio
    const equivalentAlt = `
hasil_df = df_sales.groupby("cabang", as_index=False)["omzet"].sum().sort_values("cabang", ascending=False)
hasil_df["omzet"] = hasil_df["omzet"].astype("float64")
hasil_df["rasio"] = (hasil_df["omzet"] / 1000000.0) + 1e-8
hasil_df
`;
    const altReport = await gradeSubmission(dfSpec, equivalentAlt, {
      engine,
      dataset: PANDAS_SALES_DATASET,
      seed: "df-1",
      attempt: { hintStage: 0, durationMs: 800, attempts: 1 },
    });
    expect(altReport.stars).toBe(3);

    // NaN == NaN check inside DataFrame
    const nanSpec: GradingSpec = {
      referenceCode: `
hasil_nan = df_sales[["cabang", "diskon"]].copy()
hasil_nan.loc[0, "diskon"] = float("nan")
hasil_nan
`,
      checkTarget: { kind: "dataframe", name: "hasil_nan" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:copy"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const nanReport = await gradeSubmission(nanSpec, nanSpec.referenceCode, {
      engine,
      dataset: PANDAS_SALES_DATASET,
      seed: "df-nan",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(nanReport.stars).toBe(3);

    // Ordered mismatch when expectedOrderMatters: true
    const orderedSpec: GradingSpec = {
      ...dfSpec,
      referenceCode: `hasil_df = df_sales.groupby("cabang", as_index=False)["omzet"].sum().sort_values("cabang")`,
      expectedOrderMatters: true,
      hiddenSeeds: [],
    };
    const wrongOrderReport = await gradeSubmission(
      orderedSpec,
      `hasil_df = df_sales.groupby("cabang", as_index=False)["omzet"].sum().sort_values("cabang", ascending=False)`,
      {
        engine,
        dataset: PANDAS_SALES_DATASET,
        seed: "df-ord",
        attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
      },
    );
    expect(wrongOrderReport.dims.D1.passed).toBe(false);
  });

  it("D2: missing requiredConstructs, present forbiddenConstructs, and hardcoded literal bypass fail D2", async () => {
    await engine.reset(WARUNG_DATASET);

    const spec: GradingSpec = {
      referenceCode: `hasil = [r["sku"] for r in transaksi if r["qty"] >= 2]`,
      checkTarget: { kind: "variable", name: "hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["hasComprehension"],
      forbiddenConstructs: ["hasBareExcept", "usesIterrows"],
      hiddenSeeds: ["extra_rows"],
    };

    const loopAlt = `
hasil = []
for r in transaksi:
    if r["qty"] >= 2:
        hasil.append(r["sku"])
`;
    const missingCompReport = await gradeSubmission(spec, loopAlt, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d2-1",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(missingCompReport.dims.D1.passed).toBe(true);
    expect(missingCompReport.dims.D2.passed).toBe(false);
    expect(missingCompReport.stars).toBe(1);

    const forbiddenUsed = `
try:
    hasil = [r["sku"] for r in transaksi if r["qty"] >= 2]
except:
    hasil = []
`;
    const forbiddenReport = await gradeSubmission(spec, forbiddenUsed, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d2-2",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(forbiddenReport.dims.D2.passed).toBe(false);

    // Hardcode bypass attempt with empty call
    const bypassHardcode = `hasil = ["KOPI", "TEH"] + list()`;
    const bypassReport = await gradeSubmission(spec, bypassHardcode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d2-3",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(bypassReport.dims.D2.passed).toBe(false);
  });

  it("D3: shuffle_order/fanout mismatch and in-place input mutation fail D3", async () => {
    await engine.reset(WARUNG_DATASET);

    const sortSpec: GradingSpec = {
      referenceCode: `urutan = sorted([r["sku"] for r in transaksi])`,
      checkTarget: { kind: "variable", name: "urutan" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:sorted"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
      mustPreserveInputs: true,
    };

    // Order-dependent reliance on pre-sorted input fails shuffle_order in D3
    const orderSensitiveSpec: GradingSpec = {
      referenceCode: `urutan = sorted([r["sku"] for r in transaksi])`,
      checkTarget: { kind: "variable", name: "urutan" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const alphaDataset: DatasetSpec = {
      id: "alpha-order",
      title: "Already Sorted Input",
      setupCode: `items = ["A", "B", "C"]`,
      tables: [],
      variables: [{ name: "items", type: "list[str]" }],
    };
    await engine.reset(alphaDataset);
    const alphaSpec: GradingSpec = {
      referenceCode: `urutan = sorted(items)`,
      checkTarget: { kind: "variable", name: "urutan" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const unSortedReport = await gradeSubmission(alphaSpec, `urutan = list(items)`, {
      engine,
      dataset: alphaDataset,
      seed: "d3-shuffle",
      attempt: { hintStage: 0, durationMs: 300, attempts: 1 },
    });
    expect(unSortedReport.dims.D1.passed).toBe(true);
    expect(unSortedReport.dims.D3.passed).toBe(false);
    expect(unSortedReport.dims.D3.diagnostics.some((d) => d.code === "D3_ORDER_NOT_INVARIANT")).toBe(true);
    expect(orderSensitiveSpec.referenceCode).toBeTruthy();

    await engine.reset(WARUNG_DATASET);
    const mutatingCode = `
transaksi.sort(key=lambda r: r["sku"])
urutan = [r["sku"] for r in transaksi]
`;
    const mutReport = await gradeSubmission(sortSpec, mutatingCode, {
      engine,
      dataset: WARUNG_DATASET,
      seed: "d3-mut",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(mutReport.dims.D1.passed).toBe(true);
    expect(mutReport.dims.D3.passed).toBe(false);
    expect(mutReport.dims.D3.diagnostics.some((d) => d.code === "D3_INPUT_MUTATED")).toBe(true);
    expect(mutReport.stars).toBe(1);

    // Callable mutating passed list argument in-place
    await engine.reset(EMPTY_DATASET);
    const fnSpec: GradingSpec = {
      referenceCode: `
def urutkan(items):
    return sorted(items)
`,
      checkTarget: {
        kind: "callable",
        name: "urutkan",
        testCalls: [[[3, 1, 2]], [[5, 4]]],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
      mustPreserveInputs: true,
    };
    const fnMutate = `
def urutkan(items):
    items.sort()
    return items
`;
    const fnMutReport = await gradeSubmission(fnSpec, fnMutate, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "d3-fn-mut",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(fnMutReport.dims.D1.passed).toBe(true);
    expect(fnMutReport.dims.D3.passed).toBe(false);
    expect(fnMutReport.dims.D3.diagnostics.some((d) => d.code === "D3_INPUT_MUTATED")).toBe(true);

    // Fan-out 1:N:M pandas merge trap
    await engine.reset(FANOUT_PANDAS_DATASET);
    const refFanoutAligned: GradingSpec = {
      referenceCode: `
p_sum = df_pesanan.groupby("pelanggan_id", as_index=False)["nilai"].sum()
b_sum = df_pembayaran.groupby("pelanggan_id", as_index=False)["nominal"].sum()
rekap = df_pelanggan.merge(p_sum, left_on="id", right_on="pelanggan_id", how="left").merge(b_sum, left_on="id", right_on="pelanggan_id", how="left")[["id", "nama", "nilai", "nominal"]]
rekap
`,
      checkTarget: { kind: "dataframe", name: "rekap" },
      expectedOrderMatters: false,
      requiredConstructs: ["call:merge"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const fanoutNaiveJoin = `
joined = df_pelanggan.merge(df_pesanan, left_on="id", right_on="pelanggan_id", suffixes=("", "_pes")).merge(df_pembayaran, left_on="id", right_on="pelanggan_id", suffixes=("", "_pay"))
rekap = joined.groupby(["id", "nama"], as_index=False)[["nilai", "nominal"]].sum()
rekap
`;
    const fanoutRefOk = await gradeSubmission(refFanoutAligned, refFanoutAligned.referenceCode, {
      engine,
      dataset: FANOUT_PANDAS_DATASET,
      seed: "fanout-1",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(fanoutRefOk.stars).toBe(3);

    const fanoutFail = await gradeSubmission(refFanoutAligned, fanoutNaiveJoin, {
      engine,
      dataset: FANOUT_PANDAS_DATASET,
      seed: "fanout-1",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(fanoutFail.dims.D1.passed).toBe(true);
    expect(fanoutFail.dims.D3.passed).toBe(false);
    expect(fanoutFail.dims.D3.diagnostics.some((d) => d.code === "D3_FANOUT_NOT_INVARIANT")).toBe(true);
  });

  it("D4: bare except, mutable default, == None, == float('nan'), range(len), shadowed builtins, and if depth > 3 fail D4 (★2)", async () => {
    await engine.reset(EMPTY_DATASET);

    const spec: GradingSpec = {
      referenceCode: `
def filter_valid(items, fallback=None):
    if fallback is None:
        fallback = 0
    return [x for x in items if x is not None]
`,
      checkTarget: {
        kind: "callable",
        name: "filter_valid",
        testCalls: [[[1, null, 3]], [[null]]],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };

    const unhygienic = `
def filter_valid(items, cache=[]):
    sum = 0
    hasil = []
    try:
        for i in range(len(items)):
            x = items[i]
            if x != None:
                if x != float("nan"):
                    if isinstance(x, int):
                        if x > -999999:
                            hasil.append(x)
    except:
        pass
    return hasil
`;
    const report = await gradeSubmission(spec, unhygienic, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "d4-1",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(report.dims.D1.passed).toBe(true);
    expect(report.dims.D2.passed).toBe(true);
    expect(report.dims.D3.passed).toBe(true);
    expect(report.dims.D4.passed).toBe(false);
    expect(report.stars).toBe(2);

    const codes = report.dims.D4.diagnostics.map((d) => d.code);
    expect(codes).toContain("D4_BARE_EXCEPT");
    expect(codes).toContain("D4_MUTABLE_DEFAULT");
    expect(codes).toContain("D4_EQ_NONE");
    expect(codes).toContain("D4_NAN_EQUALITY");
    expect(codes).toContain("D4_RANGE_LEN");
    expect(codes).toContain("D4_SHADOWED_BUILTIN");
    expect(codes).toContain("D4_DEEP_IF");
  });

  it("D5: .iterrows(), O(n^2) scaling failure, maxRatioVsRef, and hintStage === 3 cap at ★2", async () => {
    await engine.reset(PANDAS_SALES_DATASET);

    const vecSpec: GradingSpec = {
      referenceCode: `total_omzet = int(df_sales["omzet"].sum())`,
      checkTarget: { kind: "variable", name: "total_omzet" },
      expectedOrderMatters: false,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
      complexityBudget: { forbidIterrows: true },
    };

    const iterrowsCode = `
total_omzet = 0
for _, row in df_sales.iterrows():
    total_omzet += int(row["omzet"])
`;
    const iterReport = await gradeSubmission(vecSpec, iterrowsCode, {
      engine,
      dataset: PANDAS_SALES_DATASET,
      seed: "d5-iter",
      attempt: { hintStage: 0, durationMs: 500, attempts: 1 },
    });
    expect(iterReport.dims.D1.passed).toBe(true);
    expect(iterReport.dims.D5.passed).toBe(false);
    expect(iterReport.dims.D5.diagnostics.some((d) => d.code === "D5_FORBID_ITERROWS")).toBe(true);
    expect(iterReport.stars).toBe(2);

    // Hint stage 3 cap on otherwise perfect reference code
    const stage3Report = await gradeSubmission(vecSpec, vecSpec.referenceCode, {
      engine,
      dataset: PANDAS_SALES_DATASET,
      seed: "d5-s3",
      attempt: { hintStage: 3, durationMs: 500, attempts: 1 },
    });
    expect(stage3Report.dims.D5.passed).toBe(false);
    expect(stage3Report.dims.D5.diagnostics.some((d) => d.code === "D5_STAGE3_HINT_CAP")).toBe(true);
    expect(stage3Report.stars).toBe(2);

    // O(n^2) nested loop failing scalingSizes / maxGrowthRatio vs O(n) set
    await engine.reset(EMPTY_DATASET);
    const bigOSpec: GradingSpec = {
      referenceCode: `
def hitung_irisan(a, b):
    b_set = set(b)
    return sum(1 for x in a if x in b_set)
`,
      checkTarget: {
        kind: "callable",
        name: "hitung_irisan",
        testCalls: [[[1, 2, 3, 4], [2, 4, 6]], [[10, 20], [30]]],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
      complexityBudget: {
        scalingSizes: [50, 250],
        maxGrowthRatio: 10,
        maxRatioVsRef: 3,
        scalingSetupTemplate: `a = list(range(n))\nb = list(range(n // 2, n + n // 2))`,
        scalingCallTemplate: `hitung_irisan(a, b)`,
      },
    };

    const fastReport = await gradeSubmission(bigOSpec, bigOSpec.referenceCode, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "d5-bigo",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(fastReport.stars).toBe(3);

    const quadraticCode = `
def hitung_irisan(a, b):
    cnt = 0
    for x in a:
        for y in b:
            if x == y:
                cnt += 1
                break
    return cnt
`;
    const slowReport = await gradeSubmission(bigOSpec, quadraticCode, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "d5-bigo",
      attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
    });
    expect(slowReport.dims.D1.passed).toBe(true);
    expect(slowReport.dims.D5.passed).toBe(false);
    expect(slowReport.stars).toBe(2);

    // Explicit maxRatioVsRef failure when opCount exceeds reference budget
    const ratioSpec: GradingSpec = {
      referenceCode: `
def jumlahkan(nums):
    return sum(nums)
`,
      checkTarget: {
        kind: "callable",
        name: "jumlahkan",
        testCalls: [[[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
      complexityBudget: { maxRatioVsRef: 2.0 },
    };
    const slowLoopRatio = `
def jumlahkan(nums):
    total = 0
    for x in nums:
        total += x
        total += 0
    return total
`;
    const ratioFail = await gradeSubmission(ratioSpec, slowLoopRatio, {
      engine,
      dataset: EMPTY_DATASET,
      seed: "d5-ratio",
      attempt: { hintStage: 0, durationMs: 300, attempts: 1 },
    });
    expect(ratioFail.dims.D1.passed).toBe(true);
    expect(ratioFail.dims.D5.passed).toBe(false);
    expect(ratioFail.dims.D5.diagnostics.some((d) => d.code === "D5_OP_BUDGET_EXCEEDED")).toBe(true);
    expect(ratioFail.stars).toBe(2);
  });
});
