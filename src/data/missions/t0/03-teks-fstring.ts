import type { MissionSpec } from "@/data/types";

const ref03 = `p = produk_warung[0]
nama_bersih = p["nama"].strip().upper()
label_menu = f"{nama_bersih} - Rp {p['harga']:,.0f}"`;

export const mission03TeksFstring: MissionSpec = {
  id: "t0-03-teks-fstring",
  tier: 0,
  moduleCode: "0.3",
  slug: "t0-03-teks-fstring",
  isBoss: false,
  titleId: "t0.m03.title",
  subtitleId: "t0.m03.subtitle",
  briefId: "t0.m03.brief",
  datasetId: "warung-kas",
  starterCode: `p = produk_warung[0]
label_menu = ""`,
  gradingSpec: {
    referenceCode: ref03,
    checkTarget: { kind: "variable", name: "label_menu" },
    expectedOrderMatters: true,
    requiredConstructs: ["call:strip", "call:upper"],
    forbiddenConstructs: [],
    hiddenSeeds: ["dirty_text", "shuffle_order"],
    targetAttempts: 3,
  },
  steps: [
    {
      id: "t0-03-s1",
      stepNumber: 1,
      kind: "type_code",
      targetConstruct: "f-string & .strip().upper()",
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama", "harga"],
      expectedCode: ref03,
      actionHeadlineId: "t0.m03.s1.headline",
      whyOperationId: "t0.m03.s1.why",
      logicDisplay: 'f"{nama.strip().upper()} - Rp {harga:,.0f}"',
      workedExampleId: "t0.m03.s1.worked",
      tokenExplanations: [
        { token: ".strip()", roleId: "t0.m03.s1.tok.strip", example: 'p["nama"].strip()' },
        { token: ".upper()", roleId: "t0.m03.s1.tok.upper", example: 'p["nama"].strip().upper()' },
        { token: "f\"...{:, .0f}\"", roleId: "t0.m03.s1.tok.fstring", example: "f\"Rp {p['harga']:,.0f}\"" },
      ],
      executionStepsId: ["t0.m03.s1.exec1", "t0.m03.s1.exec2"],
      pitfallWarningId: "t0.m03.s1.pitfall",
      realWorldUseCaseId: "t0.m03.s1.usecase",
      staticHints: [
        "t0.m03.s1.hint1",
        "t0.m03.s1.hint2",
        "t0.m03.s1.hint3",
      ],
    },
  ],
  deepLesson: {
    conceptOverviewId: "t0.m03.deep.concept",
    mathSection: {
      titleId: "t0.m03.deep.mathTitle",
      equationDisplay: 'format(s, n) = upper(strip(s)) + " - Rp " + sep(n, ",", 0)',
      variables: [
        { symbol: ".strip() / .upper()", meaningId: "t0.m03.deep.var.str", pythonRef: 'p["nama"].strip().upper()' },
        { symbol: ":,.0f", meaningId: "t0.m03.deep.var.fmt", pythonRef: "f\"Rp {p['harga']:,.0f}\"" },
      ],
      workedExampleId: "t0.m03.deep.worked",
    },
    pythonMapping: {
      patternCode: ref03,
      syntaxBreakdown: [
        { syntax: ".strip().upper()", roleId: "t0.m03.deep.syn.clean", example: 'p["nama"].strip().upper()' },
        { syntax: 'f"...{val:,.0f}"', roleId: "t0.m03.deep.syn.fstring", example: "f\"Rp {p['harga']:,.0f}\"" },
      ],
      stepByStepExecutionId: [
        "t0.m03.deep.exec1",
        "t0.m03.deep.exec2",
        "t0.m03.deep.exec3",
      ],
    },
    whyUseThis: {
      reasonId: "t0.m03.deep.whyReason",
      comparison: {
        badWayLabelId: "t0.m03.deep.badLabel",
        badWayExample: 'label_menu = p["nama"] + " - Rp " + str(p["harga"])',
        goodWayLabelId: "t0.m03.deep.goodLabel",
        goodWayExample: ref03,
        verdictId: "t0.m03.deep.verdict",
      },
      realWorldUseCasesId: ["t0.m03.deep.uc1", "t0.m03.deep.uc2"],
      commonPitfallId: "t0.m03.deep.pitfall",
    },
  },
  skillWeights: {
    corePython: 0.55,
    dataCleaning: 0.3,
    pandasAnalytics: 0,
    architecturePerformance: 0.05,
    speedShortcuts: 0.1,
    automationEtl: 0,
  },
  conceptKeys: ["py.fstring", "py.str_strip", "py.str_upper", "py.number_format"],
  estimatedMinutes: 5,
  tags: ["f-string", "Rupiah", ".strip()", ".upper()"],
};
