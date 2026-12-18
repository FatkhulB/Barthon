import type { MissionSpec } from "@/data/types";

const ref02 = `p = produk_warung[0]
kemasan = {
    "lusin_penuh": p["stok"] // 12,
    "sisa_satuan": p["stok"] % 12,
    "rata_per_lusin": p["harga"] * p["stok"] / 12,
    "margin_stok": (p["harga"] - p["modal"]) * p["stok"],
}`;

export const mission02PemdasDivmod: MissionSpec = {
  id: "t0-02-pemdas-divmod",
  tier: 0,
  moduleCode: "0.2",
  slug: "t0-02-pemdas-divmod",
  isBoss: false,
  titleId: "t0.m02.title",
  subtitleId: "t0.m02.subtitle",
  briefId: "t0.m02.brief",
  datasetId: "warung-kas",
  starterCode: `p = produk_warung[0]
kemasan = {
    "lusin_penuh": 0,
    "sisa_satuan": 0,
    "rata_per_lusin": 0.0,
    "margin_stok": 0,
}`,
  gradingSpec: {
    referenceCode: ref02,
    checkTarget: { kind: "variable", name: "kemasan" },
    expectedOrderMatters: true,
    requiredConstructs: [],
    forbiddenConstructs: [],
    hiddenSeeds: ["shuffle_order", "extra_rows"],
    targetAttempts: 3,
  },
  steps: [
    {
      id: "t0-02-s1",
      stepNumber: 1,
      kind: "edit_block",
      targetConstruct: "PEMDAS, //, %, dan /",
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga", "modal", "stok"],
      expectedCode: ref02,
      actionHeadlineId: "t0.m02.s1.headline",
      whyOperationId: "t0.m02.s1.why",
      logicDisplay: "lusin = stok // 12  |  sisa = stok % 12  |  margin = (harga - modal) * stok",
      workedExampleId: "t0.m02.s1.worked",
      tokenExplanations: [
        { token: "//", roleId: "t0.m02.s1.tok.floordiv", example: 'p["stok"] // 12' },
        { token: "%", roleId: "t0.m02.s1.tok.mod", example: 'p["stok"] % 12' },
        { token: "( ... )", roleId: "t0.m02.s1.tok.parens", example: '(p["harga"] - p["modal"]) * p["stok"]' },
      ],
      executionStepsId: ["t0.m02.s1.exec1", "t0.m02.s1.exec2"],
      pitfallWarningId: "t0.m02.s1.pitfall",
      realWorldUseCaseId: "t0.m02.s1.usecase",
      staticHints: [
        "t0.m02.s1.hint1",
        "t0.m02.s1.hint2",
        "t0.m02.s1.hint3",
      ],
    },
  ],
  deepLesson: {
    conceptOverviewId: "t0.m02.deep.concept",
    mathSection: {
      titleId: "t0.m02.deep.mathTitle",
      equationDisplay: "q = floor(a / b) = a // b,   r = a mod b = a % b,   (harga - modal) * stok",
      variables: [
        { symbol: "// vs /", meaningId: "t0.m02.deep.var.div", pythonRef: 'p["stok"] // 12 vs / 12' },
        { symbol: "%", meaningId: "t0.m02.deep.var.mod", pythonRef: 'p["stok"] % 12' },
      ],
      workedExampleId: "t0.m02.deep.worked",
    },
    pythonMapping: {
      patternCode: ref02,
      syntaxBreakdown: [
        { syntax: "// dan %", roleId: "t0.m02.deep.syn.divmod", example: 'p["stok"] // 12, p["stok"] % 12' },
        { syntax: "(a - b) * c", roleId: "t0.m02.deep.syn.pemdas", example: '(p["harga"] - p["modal"]) * p["stok"]' },
      ],
      stepByStepExecutionId: [
        "t0.m02.deep.exec1",
        "t0.m02.deep.exec2",
        "t0.m02.deep.exec3",
      ],
    },
    whyUseThis: {
      reasonId: "t0.m02.deep.whyReason",
      comparison: {
        badWayLabelId: "t0.m02.deep.badLabel",
        badWayExample: 'margin_stok = p["harga"] - p["modal"] * p["stok"]',
        goodWayLabelId: "t0.m02.deep.goodLabel",
        goodWayExample: 'margin_stok = (p["harga"] - p["modal"]) * p["stok"]',
        verdictId: "t0.m02.deep.verdict",
      },
      realWorldUseCasesId: ["t0.m02.deep.uc1", "t0.m02.deep.uc2"],
      commonPitfallId: "t0.m02.deep.pitfall",
    },
  },
  skillWeights: {
    corePython: 0.7,
    dataCleaning: 0.1,
    pandasAnalytics: 0.05,
    architecturePerformance: 0.05,
    speedShortcuts: 0.1,
    automationEtl: 0,
  },
  conceptKeys: ["py.pemdas", "py.floor_division", "py.modulo"],
  estimatedMinutes: 5,
  tags: ["PEMDAS", "// vs /", "Modulo %", "Tanda Kurung"],
};
