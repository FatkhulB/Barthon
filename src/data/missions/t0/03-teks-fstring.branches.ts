import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
} from "@/data/types";
import { hashSeed, mulberry32 } from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "../helpers";
import { mission03TeksFstring } from "./03-teks-fstring";
import { buildDynamicWarungDataset, formatSeedTag } from "./dynamic-helpers";

const refB2 = `k = kas_harian[0]
total = k["omzet_tunai"] + k["omzet_qris"]
porsi_qris = (k["omzet_qris"] / total) * 100
ringkas_teks = f"[{k['tanggal'].strip()}] Total Rp {total:,.0f} (QRIS {porsi_qris:.1f}%)"`;

const refB3 = `m = menu_kafe[0]
kode = m["kode_menu"].strip().upper()
nama = m["nama_menu"].strip().title()
margin_pct = ((m["harga_jual"] - m["hpp"]) / m["harga_jual"]) * 100
kartu_menu = f"{kode} | {nama} | Rp {m['harga_jual']:,.0f} ({margin_pct:.1f}%)"`;

const refB4 = `pel = pelanggan[0]
kode = pel["kode_pelanggan"].strip().upper()
nama = pel["nama"].strip().title()
kota = (pel["kota"] or "TANPA KOTA").strip().upper()
segmen = pel["segmen"].strip().upper()
kartu_pelanggan = f"{kode} :: {nama} ({kota} - {segmen})"`;

export const mission03Branches: MissionBranchSpec[] = [
  makeDasarBranch(mission03TeksFstring, "t0.m03.b1.note"),
  makeStaticBranch({
    base: mission03TeksFstring,
    branchIndex: 2,
    difficultyLabel: "Variasi",
    complexityNoteId: "t0.m03.b2.note",
    titleId: "t0.m03.b2.title",
    subtitleId: "t0.m03.b2.subtitle",
    briefId: "t0.m03.b2.brief",
    starterCode: `k = kas_harian[0]
ringkas_teks = ""`,
    gradingSpec: {
      referenceCode: refB2,
      checkTarget: { kind: "variable", name: "ringkas_teks" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:strip"],
      forbiddenConstructs: [],
      hiddenSeeds: ["dirty_text", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "f-string Rupiah + persentase :.1f%",
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal", "omzet_tunai", "omzet_qris"],
      expectedCode: refB2,
      actionHeadlineId: "t0.m03.b2.s1.headline",
      whyOperationId: "t0.m03.b2.s1.why",
      logicDisplay: 'f"[{tgl}] Total Rp {total:,.0f} (QRIS {pct:.1f}%)"',
      workedExampleId: "t0.m03.b2.s1.worked",
      tokenExplanations: [
        { token: ":,.0f", roleId: "t0.m03.b2.s1.tok.rupiah", example: "f\"Rp {total:,.0f}\"" },
        { token: ":.1f%", roleId: "t0.m03.b2.s1.tok.pct", example: "f\"{porsi_qris:.1f}%\"" },
      ],
      executionStepsId: ["t0.m03.b2.s1.exec1", "t0.m03.b2.s1.exec2"],
      pitfallWarningId: "t0.m03.b2.s1.pitfall",
      realWorldUseCaseId: "t0.m03.b2.s1.usecase",
      staticHints: [
        "t0.m03.b2.s1.hint1",
        "t0.m03.b2.s1.hint2",
        "t0.m03.b2.s1.hint3",
      ],
    },
    tags: ["f-string", "Persen", "Kas Harian"],
  }),
  makeStaticBranch({
    base: mission03TeksFstring,
    branchIndex: 3,
    difficultyLabel: "Kompleks",
    complexityNoteId: "t0.m03.b3.note",
    titleId: "t0.m03.b3.title",
    subtitleId: "t0.m03.b3.subtitle",
    briefId: "t0.m03.b3.brief",
    datasetId: "kafe-pos",
    starterCode: `m = menu_kafe[0]
kartu_menu = ""`,
    gradingSpec: {
      referenceCode: refB3,
      checkTarget: { kind: "variable", name: "kartu_menu" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:strip", "call:upper", "call:title"],
      forbiddenConstructs: [],
      hiddenSeeds: ["dirty_text", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: ".strip().upper(), .title(), dan f-string",
      targetDatasetVar: "menu_kafe",
      targetColumns: ["kode_menu", "nama_menu", "harga_jual", "hpp"],
      expectedCode: refB3,
      actionHeadlineId: "t0.m03.b3.s1.headline",
      whyOperationId: "t0.m03.b3.s1.why",
      logicDisplay: 'f"{kode} | {nama.title()} | Rp {harga:,.0f} ({margin:.1f}%)"',
      workedExampleId: "t0.m03.b3.s1.worked",
      tokenExplanations: [
        { token: ".title()", roleId: "t0.m03.b3.s1.tok.title", example: 'm["nama_menu"].strip().title()' },
        { token: ":.1f%", roleId: "t0.m03.b3.s1.tok.pct", example: "f\"({margin_pct:.1f}%)\"" },
      ],
      executionStepsId: ["t0.m03.b3.s1.exec1", "t0.m03.b3.s1.exec2"],
      pitfallWarningId: "t0.m03.b3.s1.pitfall",
      realWorldUseCaseId: "t0.m03.b3.s1.usecase",
      staticHints: [
        "t0.m03.b3.s1.hint1",
        "t0.m03.b3.s1.hint2",
        "t0.m03.b3.s1.hint3",
      ],
    },
    estimatedMinutes: 5,
    tags: ["f-string", "Kafe POS", ".title()"],
  }),
  makeStaticBranch({
    base: mission03TeksFstring,
    branchIndex: 4,
    difficultyLabel: "Mastery",
    complexityNoteId: "t0.m03.b4.note",
    titleId: "t0.m03.b4.title",
    subtitleId: "t0.m03.b4.subtitle",
    briefId: "t0.m03.b4.brief",
    datasetId: "toko-retail",
    starterCode: `pel = pelanggan[0]
kartu_pelanggan = ""`,
    gradingSpec: {
      referenceCode: refB4,
      checkTarget: { kind: "variable", name: "kartu_pelanggan" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:strip", "call:upper", "call:title"],
      forbiddenConstructs: [],
      hiddenSeeds: ["dirty_text", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "fallback None + .strip().upper()/.title()",
      targetDatasetVar: "pelanggan",
      targetColumns: ["kode_pelanggan", "nama", "kota", "segmen"],
      expectedCode: refB4,
      actionHeadlineId: "t0.m03.b4.s1.headline",
      whyOperationId: "t0.m03.b4.s1.why",
      logicDisplay: 'kota = (pel["kota"] or "TANPA KOTA").strip().upper()',
      workedExampleId: "t0.m03.b4.s1.worked",
      tokenExplanations: [
        { token: "or \"TANPA KOTA\"", roleId: "t0.m03.b4.s1.tok.fallback", example: '(pel["kota"] or "TANPA KOTA").strip()' },
        { token: ".title()", roleId: "t0.m03.b4.s1.tok.title", example: 'pel["nama"].strip().title()' },
      ],
      executionStepsId: ["t0.m03.b4.s1.exec1", "t0.m03.b4.s1.exec2"],
      pitfallWarningId: "t0.m03.b4.s1.pitfall",
      realWorldUseCaseId: "t0.m03.b4.s1.usecase",
      staticHints: [
        "t0.m03.b4.s1.hint1",
        "t0.m03.b4.s1.hint2",
        "t0.m03.b4.s1.hint3",
      ],
    },
    estimatedMinutes: 6,
    tags: ["Retail", "None Safe", "f-string", "Mastery"],
  }),
];

const LABEL_PREFIXES = ["MENU", "KATALOG", "HARGA"] as const;

export const generateDynamic03: DynamicMissionGenerator = (base, baseDataset, seed) => {
  const rng = mulberry32(hashSeed(`m03:${seed}`));
  const prefix = LABEL_PREFIXES[Math.floor(rng() * LABEL_PREFIXES.length)];
  const seedTag = formatSeedTag(seed);
  const mutatedDataset = buildDynamicWarungDataset(baseDataset, seed);
  const refCode = `p = produk_warung[0]
nama_bersih = p["nama"].strip().upper()
label_menu = f"[${prefix}] {nama_bersih} - Rp {p['harga']:,.0f}"`;
  const branchId = `${base.id}__dyn_${seedTag}`;

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex: 5,
    difficultyLabel: "Dinamis",
    complexityNoteId: "t0.m03.dyn.note",
    isDynamic: true,
    seed,
    datasetOverride: mutatedDataset,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.D`,
      titleId: "t0.m03.dyn.title",
      briefId: "t0.m03.dyn.brief",
      starterCode: `p = produk_warung[0]\nlabel_menu = ""`,
      copyParams: { seedTag, prefix },
      gradingSpec: {
        ...base.gradingSpec,
        referenceCode: refCode,
      },
      steps: [
        {
          id: `${branchId}-s1`,
          stepNumber: 1,
          kind: "type_code",
          targetConstruct: "f-string & .strip().upper()",
          targetDatasetVar: "produk_warung",
          targetColumns: ["nama", "harga"],
          expectedCode: refCode,
          actionHeadlineId: "t0.m03.dyn.s1.headline",
          whyOperationId: "t0.m03.dyn.s1.why",
          logicDisplay: `f"[${prefix}] {nama.strip().upper()} - Rp {harga:,.0f}"`,
          workedExampleId: "t0.m03.dyn.s1.worked",
          tokenExplanations: [
            { token: ".strip().upper()", roleId: "t0.m03.dyn.s1.tok.clean", example: 'p["nama"].strip().upper()' },
            { token: ":,.0f", roleId: "t0.m03.dyn.s1.tok.fmt", example: "f\"Rp {p['harga']:,.0f}\"" },
          ],
          executionStepsId: ["t0.m03.dyn.s1.exec1", "t0.m03.dyn.s1.exec2"],
          pitfallWarningId: "t0.m03.dyn.s1.pitfall",
          realWorldUseCaseId: "t0.m03.dyn.s1.usecase",
          staticHints: [
            "t0.m03.dyn.s1.hint1",
            "t0.m03.dyn.s1.hint2",
            "t0.m03.dyn.s1.hint3",
          ],
        },
      ],
    },
  };
};
