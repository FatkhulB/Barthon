import type { MissionSpec } from "@/data/types";

const ref01 = `p = produk_warung[0]
margin_unit = p["harga"] - p["modal"]
nilai_stok = p["harga"] * p["stok"]
ringkasan = {
    "nama": p["nama"],
    "margin_unit": margin_unit,
    "nilai_stok": nilai_stok,
    "aktif": p["aktif"],
}`;

export const mission01VariabelAritmetika: MissionSpec = {
  id: "t0-01-variabel-aritmetika",
  tier: 0,
  moduleCode: "0.1",
  slug: "t0-01-variabel-aritmetika",
  isBoss: false,
  titleId: "t0.m01.title",
  subtitleId: "t0.m01.subtitle",
  briefId: "t0.m01.brief",
  datasetId: "warung-kas",
  starterCode: `p = produk_warung[0]
margin_unit = 0
nilai_stok = 0
ringkasan = {
    "nama": "",
    "margin_unit": margin_unit,
    "nilai_stok": nilai_stok,
    "aktif": False,
}`,
  gradingSpec: {
    referenceCode: ref01,
    checkTarget: { kind: "variable", name: "ringkasan" },
    expectedOrderMatters: true,
    requiredConstructs: [],
    forbiddenConstructs: [],
    hiddenSeeds: ["shuffle_order", "extra_rows"],
    targetAttempts: 3,
  },
  steps: [
    {
      id: "t0-01-s1",
      stepNumber: 1,
      kind: "type_code",
      targetConstruct: "variabel & operator + - *",
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama", "harga", "modal", "stok", "aktif"],
      expectedCode: ref01,
      actionHeadlineId: "t0.m01.s1.headline",
      whyOperationId: "t0.m01.s1.why",
      logicDisplay: "margin = harga - modal  |  nilai_stok = harga * stok",
      workedExampleId: "t0.m01.s1.worked",
      tokenExplanations: [
        { token: "=", roleId: "t0.m01.s1.tok.assign", example: "p = produk_warung[0]" },
        { token: "- / *", roleId: "t0.m01.s1.tok.arith", example: 'p["harga"] - p["modal"]' },
        { token: "{...}", roleId: "t0.m01.s1.tok.dict", example: '{"nama": ..., "aktif": ...}' },
      ],
      executionStepsId: ["t0.m01.s1.exec1", "t0.m01.s1.exec2"],
      pitfallWarningId: "t0.m01.s1.pitfall",
      realWorldUseCaseId: "t0.m01.s1.usecase",
      staticHints: [
        "t0.m01.s1.hint1",
        "t0.m01.s1.hint2",
        "t0.m01.s1.hint3",
      ],
    },
  ],
  deepLesson: {
    conceptOverviewId: "t0.m01.deep.concept",
    mathSection: {
      titleId: "t0.m01.deep.mathTitle",
      equationDisplay: "margin_unit = harga - modal   |   nilai_stok = harga * stok",
      variables: [
        { symbol: "p (dict)", meaningId: "t0.m01.deep.var.p", pythonRef: "produk_warung[0]" },
        { symbol: "int / str / bool", meaningId: "t0.m01.deep.var.types", pythonRef: 'p["harga"], p["nama"], p["aktif"]' },
      ],
      workedExampleId: "t0.m01.deep.worked",
    },
    pythonMapping: {
      patternCode: ref01,
      syntaxBreakdown: [
        { syntax: "x = ekspresi", roleId: "t0.m01.deep.syn.assign", example: "p = produk_warung[0]" },
        { syntax: "a - b, a * b", roleId: "t0.m01.deep.syn.arith", example: 'p["harga"] * p["stok"]' },
      ],
      stepByStepExecutionId: [
        "t0.m01.deep.exec1",
        "t0.m01.deep.exec2",
        "t0.m01.deep.exec3",
      ],
    },
    whyUseThis: {
      reasonId: "t0.m01.deep.whyReason",
      comparison: {
        badWayLabelId: "t0.m01.deep.badLabel",
        badWayExample: 'ringkasan = {"nama": "Kopi Tubruk", "margin_unit": 4500, "nilai_stok": 360000, "aktif": True}',
        goodWayLabelId: "t0.m01.deep.goodLabel",
        goodWayExample: ref01,
        verdictId: "t0.m01.deep.verdict",
      },
      realWorldUseCasesId: ["t0.m01.deep.uc1", "t0.m01.deep.uc2"],
      commonPitfallId: "t0.m01.deep.pitfall",
    },
  },
  skillWeights: {
    corePython: 0.75,
    dataCleaning: 0.05,
    pandasAnalytics: 0.05,
    architecturePerformance: 0.05,
    speedShortcuts: 0.1,
    automationEtl: 0,
  },
  conceptKeys: ["py.variables", "py.primitive_types", "py.basic_arithmetic"],
  estimatedMinutes: 4,
  tags: ["Pemula Nol", "Variabel", "Aritmetika"],
};
