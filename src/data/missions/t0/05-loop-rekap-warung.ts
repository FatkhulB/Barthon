import type { MissionSpec } from "@/data/types";

const ref05 = `total_omzet = 0
omzet_harian = []
biaya_harian = []
for k in kas_harian:
    omzet = k["omzet_tunai"] + k["omzet_qris"]
    total_omzet += omzet
    omzet_harian.append(omzet)
    biaya_harian.append(k["biaya_ops"])
jumlah_hari = len(omzet_harian)
total_biaya = sum(biaya_harian)
rekap_warung = {
    "jumlah_hari": jumlah_hari,
    "total_omzet": total_omzet,
    "total_biaya": total_biaya,
    "laba_bersih": total_omzet - total_biaya,
    "omzet_terendah": min(omzet_harian),
    "omzet_tertinggi": max(omzet_harian),
    "rata_rata_omzet": total_omzet / jumlah_hari,
}`;

export const mission05LoopRekapWarung: MissionSpec = {
  id: "t0-05-loop-rekap-warung",
  tier: 0,
  moduleCode: "0.5",
  slug: "t0-05-loop-rekap-warung",
  isBoss: true,
  titleId: "t0.m05.title",
  subtitleId: "t0.m05.subtitle",
  briefId: "t0.m05.brief",
  datasetId: "warung-kas",
  starterCode: `total_omzet = 0
omzet_harian = []
biaya_harian = []
# tulis loop for di sini
rekap_warung = {}`,
  gradingSpec: {
    referenceCode: ref05,
    checkTarget: { kind: "variable", name: "rekap_warung" },
    expectedOrderMatters: true,
    requiredConstructs: ["call:sum", "call:len", "call:min", "call:max"],
    forbiddenConstructs: [],
    hiddenSeeds: ["extra_rows", "shuffle_order"],
    targetAttempts: 3,
  },
  steps: [
    {
      id: "t0-05-s1",
      stepNumber: 1,
      kind: "type_code",
      targetConstruct: "for loop + akumulator + sum/len/min/max",
      targetDatasetVar: "kas_harian",
      targetColumns: ["omzet_tunai", "omzet_qris", "biaya_ops"],
      expectedCode: ref05,
      actionHeadlineId: "t0.m05.s1.headline",
      whyOperationId: "t0.m05.s1.why",
      logicDisplay:
        "total = Σ (tunai + qris)  |  laba = total - Σ biaya  |  rata = total / n",
      workedExampleId: "t0.m05.s1.worked",
      tokenExplanations: [
        { token: "for k in kas_harian:", roleId: "t0.m05.s1.tok.for", example: "for k in kas_harian:" },
        { token: "+=", roleId: "t0.m05.s1.tok.accum", example: "total_omzet += omzet" },
        { token: ".append()", roleId: "t0.m05.s1.tok.append", example: "omzet_harian.append(omzet)" },
        { token: "sum / len / min / max", roleId: "t0.m05.s1.tok.builtins", example: "min(omzet_harian)" },
      ],
      executionStepsId: ["t0.m05.s1.exec1", "t0.m05.s1.exec2"],
      pitfallWarningId: "t0.m05.s1.pitfall",
      realWorldUseCaseId: "t0.m05.s1.usecase",
      staticHints: [
        "t0.m05.s1.hint1",
        "t0.m05.s1.hint2",
        "t0.m05.s1.hint3",
      ],
    },
  ],
  deepLesson: {
    conceptOverviewId: "t0.m05.deep.concept",
    mathSection: {
      titleId: "t0.m05.deep.mathTitle",
      equationDisplay:
        "total = Σᵢ (tunaiᵢ + qrisᵢ)   |   rata = total / n   |   laba = total − Σᵢ biayaᵢ",
      variables: [
        { symbol: "i", meaningId: "t0.m05.deep.var.i", pythonRef: "for k in kas_harian" },
        { symbol: "n", meaningId: "t0.m05.deep.var.n", pythonRef: "len(omzet_harian)" },
        { symbol: "Σ", meaningId: "t0.m05.deep.var.sigma", pythonRef: "total_omzet += omzet  /  sum(biaya_harian)" },
      ],
      workedExampleId: "t0.m05.deep.worked",
    },
    pythonMapping: {
      patternCode: ref05,
      syntaxBreakdown: [
        { syntax: "for x in daftar:", roleId: "t0.m05.deep.syn.for", example: "for k in kas_harian:" },
        { syntax: "akumulator += nilai", roleId: "t0.m05.deep.syn.accum", example: "total_omzet += omzet" },
        { syntax: "sum() len() min() max()", roleId: "t0.m05.deep.syn.builtins", example: "max(omzet_harian)" },
      ],
      stepByStepExecutionId: [
        "t0.m05.deep.exec1",
        "t0.m05.deep.exec2",
        "t0.m05.deep.exec3",
      ],
    },
    whyUseThis: {
      reasonId: "t0.m05.deep.whyReason",
      comparison: {
        badWayLabelId: "t0.m05.deep.badLabel",
        badWayExample:
          'total_omzet = (kas_harian[0]["omzet_tunai"] + kas_harian[0]["omzet_qris"]) + (kas_harian[1]["omzet_tunai"] + kas_harian[1]["omzet_qris"])  # ... diketik satu per satu',
        goodWayLabelId: "t0.m05.deep.goodLabel",
        goodWayExample:
          'for k in kas_harian:\n    total_omzet += k["omzet_tunai"] + k["omzet_qris"]',
        verdictId: "t0.m05.deep.verdict",
      },
      realWorldUseCasesId: ["t0.m05.deep.uc1", "t0.m05.deep.uc2"],
      commonPitfallId: "t0.m05.deep.pitfall",
    },
  },
  skillWeights: {
    corePython: 0.6,
    dataCleaning: 0.05,
    pandasAnalytics: 0.1,
    architecturePerformance: 0.05,
    speedShortcuts: 0.1,
    automationEtl: 0.1,
  },
  conceptKeys: ["py.for_loop", "py.accumulator", "py.builtin_aggregates"],
  estimatedMinutes: 10,
  tags: ["Boss", "Perulangan", "Rekap Warung"],
};
