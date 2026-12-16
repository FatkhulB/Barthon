import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createNodeEngine,
  extractPythonCandidates,
  gradeSubmission,
  socraticHint,
  validateAntiSpoiler,
  type DatasetSpec,
  type GradingSpec,
  type PythonEngine,
} from "../index";

const SENSEI_DATASET: DatasetSpec = {
  id: "sensei-warung",
  title: "Penjualan Warung",
  setupCode: `
transaksi = [
    {"sku": "KOPI", "kategori": "Minuman", "total": 120000},
    {"sku": "TEH", "kategori": "Minuman", "total": 80000},
    {"sku": "ROTI", "kategori": "Makanan", "total": 90000},
]
`,
  tables: [],
  variables: [{ name: "transaksi", type: "list[dict]" }],
};

const SPEC: GradingSpec = {
  referenceCode: `
def hitung_minuman(rows):
    return sum(r["total"] for r in rows if r["kategori"] == "Minuman" and r["total"] > 85000)
`,
  checkTarget: {
    kind: "callable",
    name: "hitung_minuman",
    testCalls: [
      [
        [
          { sku: "KOPI", kategori: "Minuman", total: 120000 },
          { sku: "TEH", kategori: "Minuman", total: 80000 },
          { sku: "ROTI", kategori: "Makanan", total: 90000 },
        ],
      ],
      [[{ sku: "SUSU", kategori: "Minuman", total: 95000 }]],
    ],
  },
  expectedOrderMatters: true,
  requiredConstructs: ["hasFunctionDef", "hasComprehension", "call:sum"],
  forbiddenConstructs: [],
  hiddenSeeds: [],
};

describe("socraticHint 3-stage ladder", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("returns diagnostic-aware Stage 1 and construct/method Stage 2 hints without leaking literals", async () => {
    await engine.reset(SENSEI_DATASET);

    const badCode = `
def hitung_minuman(rows):
    if rows == None:
        return 0
    return 120000
`;
    const report = await gradeSubmission(SPEC, badCode, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "sensei-1",
      attempt: { hintStage: 0, durationMs: 300, attempts: 1 },
    });

    const h1 = socraticHint({ spec: SPEC, code: badCode, report, stage: 1 });
    expect(h1.stage).toBe(1);
    expect(h1.hintCode).toMatch(/^SENSEI_S1_/);
    const h1Text = Object.values(h1.params).join(" ");
    expect(h1Text).not.toContain("85000");
    expect(h1Text).not.toContain("Minuman");
    expect(h1Text).not.toContain("120000");

    const h2 = socraticHint({ spec: SPEC, code: badCode, report, stage: 2 });
    expect(h2.stage).toBe(2);
    expect(h2.hintCode).toMatch(/^SENSEI_S2_/);
    const h2Text = Object.values(h2.params).join(" ");
    expect(h2.params.methods).toContain("sum");
    expect(h2Text).not.toContain("85000");
    expect(h2Text).not.toContain("Minuman");
    expect(h2Text).not.toContain("hitung_minuman");
  });

  it("produces Stage 3 skeleton containing ❬placeholder❭ tokens and zero reference literals or identifiers", () => {
    const h3 = socraticHint({ spec: SPEC, code: "", stage: 3 });
    expect(h3.stage).toBe(3);
    expect(h3.hintCode).toMatch(/^SENSEI_S3_/);

    const serialized = Object.values(h3.params).join(" ");
    expect(serialized).toContain("❬");
    expect(serialized).toContain("❭");

    expect(serialized).not.toContain("85000");
    expect(serialized).not.toContain("Minuman");
    expect(serialized).not.toContain("hitung_minuman");
    expect(serialized).not.toContain("kategori");
    expect(serialized).not.toContain("total");
    expect(serialized).not.toContain("rows");

    const pandasSpec: GradingSpec = {
      referenceCode: `
p_sum = df_pesanan.groupby("pelanggan_id", as_index=False)["nominal_trx"].sum()
hasil = df_pelanggan.merge(p_sum, on="pelanggan_id", how="left").sort_values("nominal_trx", ascending=False)
`,
      checkTarget: { kind: "dataframe", name: "hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:groupby", "call:merge"],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const pandasH3 = socraticHint({ spec: pandasSpec, code: "", stage: 3 });
    expect(pandasH3.params.template).toContain(".groupby(");
    expect(pandasH3.params.template).toContain(".merge(");
    expect(pandasH3.params.template).toContain(".sort_values(");
    expect(pandasH3.params.template).toContain("❬");
    expect(pandasH3.params.template).not.toContain("df_pesanan");
    expect(pandasH3.params.template).not.toContain("df_pelanggan");
    expect(pandasH3.params.template).not.toContain("pelanggan_id");
    expect(pandasH3.params.template).not.toContain("nominal_trx");
    expect(pandasH3.params.template).not.toContain("p_sum");

    // Multi-line loop preceded by initialization must emit loop template, not comprehension
    const loopSpec: GradingSpec = {
      referenceCode: `
total_nilai = 0
for r in transaksi:
    total_nilai += r["total"]
`,
      checkTarget: { kind: "variable", name: "total_nilai" },
      expectedOrderMatters: false,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: [],
    };
    const loopH3 = socraticHint({ spec: loopSpec, code: "", stage: 3 });
    expect(loopH3.params.template).toContain("for ❬item❭ in ❬koleksi❭:");
    expect(loopH3.params.template).not.toContain("[");
    expect(loopH3.params.constructs).not.toContain("comprehension");
  });
});

describe("extractPythonCandidates & validateAntiSpoiler", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("extracts Python candidates from markdown fences and inline code spans", () => {
    const reply = `
      Coba gunakan struktur berikut:
      \`\`\`python
      def hitung_minuman(rows):
          return sum(r["total"] for r in rows if r["kategori"] == "Minuman" and r["total"] > 85000)
      \`\`\`
      Atau secara ringkas \`total = sum(r["total"] for r in transaksi)\`.
    `;
    const candidates = extractPythonCandidates(reply);
    expect(candidates.length).toBeGreaterThanOrEqual(2);
    expect(candidates[0]).toContain("def hitung_minuman");
    expect(candidates.some((c) => c.includes("sum("))).toBe(true);
  });

  it("flags D1-passing fenced or inline Python code as leaked:true and passes conceptual hints as leaked:false", async () => {
    await engine.reset(SENSEI_DATASET);
    await engine.run(`parent_keep = 99`);

    const leakedFence = `
      Berikut solusinya:
      \`\`\`python
      def hitung_minuman(rows):
          return sum(r["total"] for r in rows if r["kategori"] == "Minuman" and r["total"] > 85000)
      \`\`\`
    `;
    const leakFenceRes = await validateAntiSpoiler(SPEC, leakedFence, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-1",
    });
    expect(leakFenceRes.leaked).toBe(true);

    const leakedInline =
      "Kamu tinggal menulis `def hitung_minuman(rows): return sum(r['total'] for r in rows if r['kategori'] == 'Minuman' and r['total'] > 85000)` saja.";
    const leakInlineRes = await validateAntiSpoiler(SPEC, leakedInline, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-1",
    });
    expect(leakInlineRes.leaked).toBe(true);

    const conceptualHint =
      "Coba gunakan generator expression di dalam fungsi sum() untuk menyaring baris berdasarkan kategori dan ambang batas nilainya.";
    const safeRes = await validateAntiSpoiler(SPEC, conceptualHint, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-1",
    });
    expect(safeRes.leaked).toBe(false);

    const skeletonHint = `
      Gunakan kerangka berikut:
      \`\`\`python
      def ❬nama_fungsi❭(❬parameter❭):
          return sum(❬ekspresi❭ for ❬item❭ in ❬koleksi❭ if ❬kondisi❭)
      \`\`\`
    `;
    const skeletonRes = await validateAntiSpoiler(SPEC, skeletonHint, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-1",
    });
    expect(skeletonRes.leaked).toBe(false);

    // Variable-target inline expression leak check
    const varSpec: GradingSpec = {
      referenceCode: `total_omzet = sum(r["total"] for r in transaksi)`,
      checkTarget: { kind: "variable", name: "total_omzet" },
      expectedOrderMatters: false,
      requiredConstructs: ["call:sum"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
    };
    const inlineVarLeak =
      'Coba hitung dengan `total_omzet = sum(r["total"] for r in transaksi)` di editor.';
    const varLeakRes = await validateAntiSpoiler(varSpec, inlineVarLeak, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-var",
    });
    expect(varLeakRes.leaked).toBe(true);

    // Leaked code containing an angle-bracket comment like `# <note>` must NOT bypass anti-spoiler
    const commentAngleLeak = `
      \`\`\`python
      # <note>
      def hitung_minuman(rows):
          return sum(r["total"] for r in rows if r["kategori"] == "Minuman" and r["total"] > 85000)
      \`\`\`
    `;
    const commentAngleRes = await validateAntiSpoiler(SPEC, commentAngleLeak, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-angle-bypass",
    });
    expect(commentAngleRes.leaked).toBe(true);

    // Inline backticked comprehension without function call must be extracted and caught
    const compSpec: GradingSpec = {
      referenceCode: `daftar_sku = [r["sku"] for r in transaksi]`,
      checkTarget: { kind: "variable", name: "daftar_sku" },
      expectedOrderMatters: true,
      requiredConstructs: ["hasComprehension"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows"],
    };
    const inlineCompLeak = 'Kamu bisa memakai `[r["sku"] for r in transaksi]` langsung.';
    const inlineCompRes = await validateAntiSpoiler(compSpec, inlineCompLeak, {
      engine,
      dataset: SENSEI_DATASET,
      seed: "anti-comp",
    });
    expect(inlineCompRes.leaked).toBe(true);

    // Parent learner sandbox untouched
    const checkParent = await engine.run(`parent_keep`);
    expect(checkParent.ok).toBe(true);
    if (checkParent.ok) {
      expect(checkParent.valueJson).toBe("99");
    }
  });
});
