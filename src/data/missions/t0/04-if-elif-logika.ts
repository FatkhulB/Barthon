import type { MissionSpec } from "@/data/types";

const ref04 = `p = produk_warung[0]
layak_promo = (p["kategori"] == "Minuman" or p["kategori"] == "Snack") and p["stok"] >= 50 and p["aktif"]
if not p["aktif"]:
    status_stok = "NONAKTIF"
elif p["stok"] == 0:
    status_stok = "HABIS"
elif p["stok"] < 20:
    status_stok = "MENIPIS"
else:
    status_stok = "AMAN"
hasil = {"layak_promo": layak_promo, "status_stok": status_stok}`;

export const mission04IfElifLogika: MissionSpec = {
  id: "t0-04-if-elif-logika",
  tier: 0,
  moduleCode: "0.4",
  slug: "t0-04-if-elif-logika",
  isBoss: false,
  titleId: "t0.m04.title",
  subtitleId: "t0.m04.subtitle",
  briefId: "t0.m04.brief",
  datasetId: "warung-kas",
  starterCode: `p = produk_warung[0]
layak_promo = False
status_stok = ""
hasil = {"layak_promo": layak_promo, "status_stok": status_stok}`,
  gradingSpec: {
    referenceCode: ref04,
    checkTarget: { kind: "variable", name: "hasil" },
    expectedOrderMatters: true,
    requiredConstructs: [],
    forbiddenConstructs: [],
    hiddenSeeds: ["shuffle_order", "extra_rows"],
    targetAttempts: 3,
  },
  steps: [
    {
      id: "t0-04-s1",
      stepNumber: 1,
      kind: "type_code",
      targetConstruct: "if / elif / else & and / or / not",
      targetDatasetVar: "produk_warung",
      targetColumns: ["kategori", "stok", "aktif"],
      expectedCode: ref04,
      actionHeadlineId: "t0.m04.s1.headline",
      whyOperationId: "t0.m04.s1.why",
      logicDisplay:
        "promo = (Minuman ∨ Snack) ∧ stok ≥ 50 ∧ aktif  |  status: NONAKTIF → HABIS → MENIPIS → AMAN",
      workedExampleId: "t0.m04.s1.worked",
      tokenExplanations: [
        { token: "( ... or ... )", roleId: "t0.m04.s1.tok.paren", example: '(p["kategori"] == "Minuman" or p["kategori"] == "Snack")' },
        { token: "and / not", roleId: "t0.m04.s1.tok.bool", example: 'not p["aktif"]' },
        { token: "if / elif / else", roleId: "t0.m04.s1.tok.branch", example: 'elif p["stok"] < 20:' },
      ],
      executionStepsId: ["t0.m04.s1.exec1", "t0.m04.s1.exec2"],
      pitfallWarningId: "t0.m04.s1.pitfall",
      realWorldUseCaseId: "t0.m04.s1.usecase",
      staticHints: [
        "t0.m04.s1.hint1",
        "t0.m04.s1.hint2",
        "t0.m04.s1.hint3",
      ],
    },
  ],
  deepLesson: {
    conceptOverviewId: "t0.m04.deep.concept",
    mathSection: {
      titleId: "t0.m04.deep.mathTitle",
      equationDisplay:
        "promo = (A ∨ B) ∧ C ∧ D   —   bukan   A ∨ (B ∧ C ∧ D)",
      variables: [
        { symbol: "A, B", meaningId: "t0.m04.deep.var.ab", pythonRef: 'p["kategori"] == "Minuman", p["kategori"] == "Snack"' },
        { symbol: "C", meaningId: "t0.m04.deep.var.c", pythonRef: 'p["stok"] >= 50' },
        { symbol: "D", meaningId: "t0.m04.deep.var.d", pythonRef: 'p["aktif"]' },
      ],
      workedExampleId: "t0.m04.deep.worked",
    },
    pythonMapping: {
      patternCode: ref04,
      syntaxBreakdown: [
        { syntax: "== != < > <= >=", roleId: "t0.m04.deep.syn.compare", example: 'p["stok"] >= 50' },
        { syntax: "and / or / not", roleId: "t0.m04.deep.syn.bool", example: '(a or b) and not c' },
        { syntax: "if / elif / else", roleId: "t0.m04.deep.syn.branch", example: 'elif p["stok"] == 0:' },
      ],
      stepByStepExecutionId: [
        "t0.m04.deep.exec1",
        "t0.m04.deep.exec2",
        "t0.m04.deep.exec3",
      ],
    },
    whyUseThis: {
      reasonId: "t0.m04.deep.whyReason",
      comparison: {
        badWayLabelId: "t0.m04.deep.badLabel",
        badWayExample:
          'layak_promo = p["kategori"] == "Minuman" or p["kategori"] == "Snack" and p["stok"] >= 50 and p["aktif"]',
        goodWayLabelId: "t0.m04.deep.goodLabel",
        goodWayExample:
          'layak_promo = (p["kategori"] == "Minuman" or p["kategori"] == "Snack") and p["stok"] >= 50 and p["aktif"]',
        verdictId: "t0.m04.deep.verdict",
      },
      realWorldUseCasesId: ["t0.m04.deep.uc1", "t0.m04.deep.uc2"],
      commonPitfallId: "t0.m04.deep.pitfall",
    },
  },
  skillWeights: {
    corePython: 0.7,
    dataCleaning: 0.1,
    pandasAnalytics: 0,
    architecturePerformance: 0.1,
    speedShortcuts: 0.1,
    automationEtl: 0,
  },
  conceptKeys: ["py.if_elif_else", "py.boolean_logic", "py.operator_precedence"],
  estimatedMinutes: 6,
  tags: ["Pemula Nol", "Percabangan", "Logika Boolean"],
};
