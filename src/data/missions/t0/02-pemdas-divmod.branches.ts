import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
} from "@/data/types";
import { hashSeed, mulberry32 } from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "../helpers";
import { mission02PemdasDivmod } from "./02-pemdas-divmod";
import { buildDynamicWarungDataset, formatSeedTag } from "./dynamic-helpers";

const refB2 = `k = kas_harian[0]
pecahan_kas = {
    "lembar_50rb": k["omzet_tunai"] // 50000,
    "sisa_tunai": k["omzet_tunai"] % 50000,
    "rasio_qris": k["omzet_qris"] / (k["omzet_tunai"] + k["omzet_qris"]),
}`;

const refB3 = `o = pesanan_kafe[0]
ringkasan_tray = {
    "tray_penuh": o["qty"] // 4,
    "cup_sisa": o["qty"] % 4,
    "total_net": o["qty"] * (o["harga_satuan"] - o["diskon_unit"]),
    "diskon_pct": (o["diskon_unit"] * 100) / o["harga_satuan"],
}`;

const refB4 = `s = sku_retail[0]
audit_paket = {
    "kardus_penuh": s["stok"] // 6,
    "unit_sisa": s["stok"] % 6,
    "margin_persen": ((s["harga_jual"] - s["harga_beli"]) * 100) / s["harga_jual"],
    "potensi_margin": (s["harga_jual"] - s["harga_beli"]) * s["stok"],
}`;

export const mission02Branches: MissionBranchSpec[] = [
  makeDasarBranch(mission02PemdasDivmod, "t0.m02.b1.note"),
  makeStaticBranch({
    base: mission02PemdasDivmod,
    branchIndex: 2,
    difficultyLabel: "Variasi",
    complexityNoteId: "t0.m02.b2.note",
    titleId: "t0.m02.b2.title",
    subtitleId: "t0.m02.b2.subtitle",
    briefId: "t0.m02.b2.brief",
    starterCode: `k = kas_harian[0]
pecahan_kas = {
    "lembar_50rb": 0,
    "sisa_tunai": 0,
    "rasio_qris": 0.0,
}`,
    gradingSpec: {
      referenceCode: refB2,
      checkTarget: { kind: "variable", name: "pecahan_kas" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "edit_block",
      targetConstruct: "// 50000, % 50000, dan pembagian bertanda kurung",
      targetDatasetVar: "kas_harian",
      targetColumns: ["omzet_tunai", "omzet_qris"],
      expectedCode: refB2,
      actionHeadlineId: "t0.m02.b2.s1.headline",
      whyOperationId: "t0.m02.b2.s1.why",
      logicDisplay: "lembar = tunai // 50000  |  rasio = qris / (tunai + qris)",
      workedExampleId: "t0.m02.b2.s1.worked",
      tokenExplanations: [
        { token: "// 50000", roleId: "t0.m02.b2.s1.tok.floor", example: 'k["omzet_tunai"] // 50000' },
        { token: "/ (...)", roleId: "t0.m02.b2.s1.tok.ratio", example: 'k["omzet_qris"] / (k["omzet_tunai"] + k["omzet_qris"])' },
      ],
      executionStepsId: ["t0.m02.b2.s1.exec1", "t0.m02.b2.s1.exec2"],
      pitfallWarningId: "t0.m02.b2.s1.pitfall",
      realWorldUseCaseId: "t0.m02.b2.s1.usecase",
      staticHints: [
        "t0.m02.b2.s1.hint1",
        "t0.m02.b2.s1.hint2",
        "t0.m02.b2.s1.hint3",
      ],
    },
    tags: ["PEMDAS", "Pecahan Kas", "// %"],
  }),
  makeStaticBranch({
    base: mission02PemdasDivmod,
    branchIndex: 3,
    difficultyLabel: "Kompleks",
    complexityNoteId: "t0.m02.b3.note",
    titleId: "t0.m02.b3.title",
    subtitleId: "t0.m02.b3.subtitle",
    briefId: "t0.m02.b3.brief",
    datasetId: "kafe-pos",
    starterCode: `o = pesanan_kafe[0]
ringkasan_tray = {}`,
    gradingSpec: {
      referenceCode: refB3,
      checkTarget: { kind: "variable", name: "ringkasan_tray" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "edit_block",
      targetConstruct: "kapasitas tray // 4, % 4 & persentase diskon",
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["qty", "harga_satuan", "diskon_unit"],
      expectedCode: refB3,
      actionHeadlineId: "t0.m02.b3.s1.headline",
      whyOperationId: "t0.m02.b3.s1.why",
      logicDisplay: "tray = qty // 4  |  net = qty * (harga - diskon)",
      workedExampleId: "t0.m02.b3.s1.worked",
      tokenExplanations: [
        { token: "// 4 & % 4", roleId: "t0.m02.b3.s1.tok.tray", example: 'o["qty"] // 4, o["qty"] % 4' },
        { token: "(...)", roleId: "t0.m02.b3.s1.tok.pemdas", example: 'o["qty"] * (o["harga_satuan"] - o["diskon_unit"])' },
      ],
      executionStepsId: ["t0.m02.b3.s1.exec1", "t0.m02.b3.s1.exec2"],
      pitfallWarningId: "t0.m02.b3.s1.pitfall",
      realWorldUseCaseId: "t0.m02.b3.s1.usecase",
      staticHints: [
        "t0.m02.b3.s1.hint1",
        "t0.m02.b3.s1.hint2",
        "t0.m02.b3.s1.hint3",
      ],
    },
    estimatedMinutes: 5,
    tags: ["PEMDAS", "Kafe POS", "Tray"],
  }),
  makeStaticBranch({
    base: mission02PemdasDivmod,
    branchIndex: 4,
    difficultyLabel: "Mastery",
    complexityNoteId: "t0.m02.b4.note",
    titleId: "t0.m02.b4.title",
    subtitleId: "t0.m02.b4.subtitle",
    briefId: "t0.m02.b4.brief",
    datasetId: "toko-retail",
    starterCode: `s = sku_retail[0]
audit_paket = {}`,
    gradingSpec: {
      referenceCode: refB4,
      checkTarget: { kind: "variable", name: "audit_paket" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "edit_block",
      targetConstruct: "kardus // 6, % 6, margin % bertanda kurung",
      targetDatasetVar: "sku_retail",
      targetColumns: ["harga_jual", "harga_beli", "stok"],
      expectedCode: refB4,
      actionHeadlineId: "t0.m02.b4.s1.headline",
      whyOperationId: "t0.m02.b4.s1.why",
      logicDisplay: "margin_persen = ((jual - beli) * 100) / jual",
      workedExampleId: "t0.m02.b4.s1.worked",
      tokenExplanations: [
        { token: "((...) * 100) / ...", roleId: "t0.m02.b4.s1.tok.pct", example: '((s["harga_jual"] - s["harga_beli"]) * 100) / s["harga_jual"]' },
        { token: "// 6 & % 6", roleId: "t0.m02.b4.s1.tok.box", example: 's["stok"] // 6' },
      ],
      executionStepsId: ["t0.m02.b4.s1.exec1", "t0.m02.b4.s1.exec2"],
      pitfallWarningId: "t0.m02.b4.s1.pitfall",
      realWorldUseCaseId: "t0.m02.b4.s1.usecase",
      staticHints: [
        "t0.m02.b4.s1.hint1",
        "t0.m02.b4.s1.hint2",
        "t0.m02.b4.s1.hint3",
      ],
    },
    estimatedMinutes: 6,
    tags: ["Retail", "PEMDAS", "Mastery"],
  }),
];

const PACK_SIZES = [6, 10, 12, 24] as const;

export const generateDynamic02: DynamicMissionGenerator = (base, baseDataset, seed) => {
  const rng = mulberry32(hashSeed(`m02:${seed}`));
  const packSize = PACK_SIZES[Math.floor(rng() * PACK_SIZES.length)];
  const seedTag = formatSeedTag(seed);
  const mutatedDataset = buildDynamicWarungDataset(baseDataset, seed);
  const refCode = `p = produk_warung[0]
kemasan = {
    "paket_penuh": p["stok"] // ${packSize},
    "sisa_satuan": p["stok"] % ${packSize},
    "rata_per_paket": p["harga"] * p["stok"] / ${packSize},
    "margin_stok": (p["harga"] - p["modal"]) * p["stok"],
}`;
  const branchId = `${base.id}__dyn_${seedTag}`;

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex: 5,
    difficultyLabel: "Dinamis",
    complexityNoteId: "t0.m02.dyn.note",
    isDynamic: true,
    seed,
    datasetOverride: mutatedDataset,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.D`,
      titleId: "t0.m02.dyn.title",
      briefId: "t0.m02.dyn.brief",
      starterCode: `p = produk_warung[0]\nkemasan = {}`,
      copyParams: { seedTag, packSize },
      gradingSpec: {
        ...base.gradingSpec,
        referenceCode: refCode,
      },
      steps: [
        {
          id: `${branchId}-s1`,
          stepNumber: 1,
          kind: "edit_block",
          targetConstruct: `// ${packSize}, % ${packSize}, dan tanda kurung PEMDAS`,
          targetDatasetVar: "produk_warung",
          targetColumns: ["harga", "modal", "stok"],
          expectedCode: refCode,
          actionHeadlineId: "t0.m02.dyn.s1.headline",
          whyOperationId: "t0.m02.dyn.s1.why",
          logicDisplay: `paket = stok // ${packSize}  |  sisa = stok % ${packSize}`,
          workedExampleId: "t0.m02.dyn.s1.worked",
          tokenExplanations: [
            { token: `// ${packSize}`, roleId: "t0.m02.dyn.s1.tok.floor", example: `p["stok"] // ${packSize}` },
            { token: `( ... )`, roleId: "t0.m02.dyn.s1.tok.parens", example: '(p["harga"] - p["modal"]) * p["stok"]' },
          ],
          executionStepsId: ["t0.m02.dyn.s1.exec1", "t0.m02.dyn.s1.exec2"],
          pitfallWarningId: "t0.m02.dyn.s1.pitfall",
          realWorldUseCaseId: "t0.m02.dyn.s1.usecase",
          staticHints: [
            "t0.m02.dyn.s1.hint1",
            "t0.m02.dyn.s1.hint2",
            "t0.m02.dyn.s1.hint3",
          ],
        },
      ],
    },
  };
};
