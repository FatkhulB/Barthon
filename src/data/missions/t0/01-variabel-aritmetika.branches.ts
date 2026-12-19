import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
} from "@/data/types";
import { hashSeed, mulberry32 } from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "../helpers";
import { mission01VariabelAritmetika } from "./01-variabel-aritmetika";
import { buildDynamicWarungDataset, formatSeedTag } from "./dynamic-helpers";

const refB2 = `k = kas_harian[0]
total_omzet = k["omzet_tunai"] + k["omzet_qris"]
laba_kotor = total_omzet - k["biaya_ops"]
ringkasan_kas = {
    "tanggal": k["tanggal"],
    "total_omzet": total_omzet,
    "laba_kotor": laba_kotor,
}`;

const refB3 = `o = pesanan_kafe[0]
tagihan_kotor = o["qty"] * o["harga_satuan"]
diskon_total = o["qty"] * o["diskon_unit"]
tagihan_bersih = tagihan_kotor - diskon_total
ringkasan_order = {
    "kode": o["kode_pesanan"],
    "tagihan_kotor": tagihan_kotor,
    "diskon_total": diskon_total,
    "tagihan_bersih": tagihan_bersih,
}`;

const refB4 = `awal = sku_retail[0]
akhir = sku_retail[-1]
nilai_awal = awal["harga_jual"] * awal["stok"]
nilai_akhir = akhir["harga_jual"] * akhir["stok"]
audit_sku = {
    "sku_awal": awal["sku"],
    "sku_akhir": akhir["sku"],
    "selisih_harga": abs(awal["harga_jual"] - akhir["harga_jual"]),
    "total_nilai_aset": nilai_awal + nilai_akhir,
}`;

export const mission01Branches: MissionBranchSpec[] = [
  makeDasarBranch(mission01VariabelAritmetika, "t0.m01.b1.note"),
  makeStaticBranch({
    base: mission01VariabelAritmetika,
    branchIndex: 2,
    difficultyLabel: "Variasi",
    complexityNoteId: "t0.m01.b2.note",
    titleId: "t0.m01.b2.title",
    subtitleId: "t0.m01.b2.subtitle",
    briefId: "t0.m01.b2.brief",
    starterCode: `k = kas_harian[0]
ringkasan_kas = {
    "tanggal": "",
    "total_omzet": 0,
    "laba_kotor": 0,
}`,
    gradingSpec: {
      referenceCode: refB2,
      checkTarget: { kind: "variable", name: "ringkasan_kas" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "penjumlahan & pengurangan kas",
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal", "omzet_tunai", "omzet_qris", "biaya_ops"],
      expectedCode: refB2,
      actionHeadlineId: "t0.m01.b2.s1.headline",
      whyOperationId: "t0.m01.b2.s1.why",
      logicDisplay: "total_omzet = tunai + qris  |  laba_kotor = total_omzet - biaya_ops",
      workedExampleId: "t0.m01.b2.s1.worked",
      tokenExplanations: [
        { token: "+", roleId: "t0.m01.b2.s1.tok.plus", example: 'k["omzet_tunai"] + k["omzet_qris"]' },
        { token: "-", roleId: "t0.m01.b2.s1.tok.minus", example: 'total_omzet - k["biaya_ops"]' },
      ],
      executionStepsId: ["t0.m01.b2.s1.exec1", "t0.m01.b2.s1.exec2"],
      pitfallWarningId: "t0.m01.b2.s1.pitfall",
      realWorldUseCaseId: "t0.m01.b2.s1.usecase",
      staticHints: [
        "t0.m01.b2.s1.hint1",
        "t0.m01.b2.s1.hint2",
        "t0.m01.b2.s1.hint3",
      ],
    },
    tags: ["Variabel", "Kas Harian", "Aritmetika"],
  }),
  makeStaticBranch({
    base: mission01VariabelAritmetika,
    branchIndex: 3,
    difficultyLabel: "Kompleks",
    complexityNoteId: "t0.m01.b3.note",
    titleId: "t0.m01.b3.title",
    subtitleId: "t0.m01.b3.subtitle",
    briefId: "t0.m01.b3.brief",
    datasetId: "kafe-pos",
    starterCode: `o = pesanan_kafe[0]
ringkasan_order = {
    "kode": "",
    "tagihan_kotor": 0,
    "diskon_total": 0,
    "tagihan_bersih": 0,
}`,
    gradingSpec: {
      referenceCode: refB3,
      checkTarget: { kind: "variable", name: "ringkasan_order" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "perkalian qty × harga & diskon",
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["kode_pesanan", "qty", "harga_satuan", "diskon_unit"],
      expectedCode: refB3,
      actionHeadlineId: "t0.m01.b3.s1.headline",
      whyOperationId: "t0.m01.b3.s1.why",
      logicDisplay: "bersih = (qty * harga_satuan) - (qty * diskon_unit)",
      workedExampleId: "t0.m01.b3.s1.worked",
      tokenExplanations: [
        { token: "*", roleId: "t0.m01.b3.s1.tok.mul", example: 'o["qty"] * o["harga_satuan"]' },
        { token: "-", roleId: "t0.m01.b3.s1.tok.sub", example: "tagihan_kotor - diskon_total" },
      ],
      executionStepsId: ["t0.m01.b3.s1.exec1", "t0.m01.b3.s1.exec2"],
      pitfallWarningId: "t0.m01.b3.s1.pitfall",
      realWorldUseCaseId: "t0.m01.b3.s1.usecase",
      staticHints: [
        "t0.m01.b3.s1.hint1",
        "t0.m01.b3.s1.hint2",
        "t0.m01.b3.s1.hint3",
      ],
    },
    estimatedMinutes: 5,
    tags: ["Variabel", "Kafe POS", "Diskon"],
  }),
  makeStaticBranch({
    base: mission01VariabelAritmetika,
    branchIndex: 4,
    difficultyLabel: "Mastery",
    complexityNoteId: "t0.m01.b4.note",
    titleId: "t0.m01.b4.title",
    subtitleId: "t0.m01.b4.subtitle",
    briefId: "t0.m01.b4.brief",
    datasetId: "toko-retail",
    starterCode: `awal = sku_retail[0]
akhir = sku_retail[-1]
audit_sku = {}`,
    gradingSpec: {
      referenceCode: refB4,
      checkTarget: { kind: "variable", name: "audit_sku" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:abs"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "indexing [0] & [-1] + abs()",
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku", "harga_jual", "stok"],
      expectedCode: refB4,
      actionHeadlineId: "t0.m01.b4.s1.headline",
      whyOperationId: "t0.m01.b4.s1.why",
      logicDisplay: "selisih = |harga_awal - harga_akhir|  |  aset = Σ(harga * stok)",
      workedExampleId: "t0.m01.b4.s1.worked",
      tokenExplanations: [
        { token: "[-1]", roleId: "t0.m01.b4.s1.tok.neg", example: "sku_retail[-1]" },
        { token: "abs()", roleId: "t0.m01.b4.s1.tok.abs", example: 'abs(awal["harga_jual"] - akhir["harga_jual"])' },
      ],
      executionStepsId: ["t0.m01.b4.s1.exec1", "t0.m01.b4.s1.exec2"],
      pitfallWarningId: "t0.m01.b4.s1.pitfall",
      realWorldUseCaseId: "t0.m01.b4.s1.usecase",
      staticHints: [
        "t0.m01.b4.s1.hint1",
        "t0.m01.b4.s1.hint2",
        "t0.m01.b4.s1.hint3",
      ],
    },
    estimatedMinutes: 5,
    tags: ["Retail", "Indexing", "Mastery"],
  }),
];

export const generateDynamic01: DynamicMissionGenerator = (base, baseDataset, seed) => {
  const rng = mulberry32(hashSeed(`m01:${seed}`));
  const idx = Math.floor(rng() * 4);
  const seedTag = formatSeedTag(seed);
  const mutatedDataset = buildDynamicWarungDataset(baseDataset, seed);
  const refCode = `p = produk_warung[${idx}]
margin_unit = p["harga"] - p["modal"]
nilai_stok = p["harga"] * p["stok"]
ringkasan = {
    "nama": p["nama"],
    "margin_unit": margin_unit,
    "nilai_stok": nilai_stok,
    "aktif": p["aktif"],
}`;
  const branchId = `${base.id}__dyn_${seedTag}`;

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex: 5,
    difficultyLabel: "Dinamis",
    complexityNoteId: "t0.m01.dyn.note",
    isDynamic: true,
    seed,
    datasetOverride: mutatedDataset,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.D`,
      titleId: "t0.m01.dyn.title",
      briefId: "t0.m01.dyn.brief",
      starterCode: `p = produk_warung[${idx}]\nringkasan = {}`,
      copyParams: { seedTag, idx },
      gradingSpec: {
        ...base.gradingSpec,
        referenceCode: refCode,
      },
      steps: [
        {
          id: `${branchId}-s1`,
          stepNumber: 1,
          kind: "type_code",
          targetConstruct: "variabel & operator + - *",
          targetDatasetVar: "produk_warung",
          targetColumns: ["nama", "harga", "modal", "stok", "aktif"],
          expectedCode: refCode,
          actionHeadlineId: "t0.m01.dyn.s1.headline",
          whyOperationId: "t0.m01.dyn.s1.why",
          logicDisplay: `produk_warung[${idx}] → margin_unit & nilai_stok`,
          workedExampleId: "t0.m01.dyn.s1.worked",
          tokenExplanations: [
            { token: `[${idx}]`, roleId: "t0.m01.dyn.s1.tok.idx", example: `produk_warung[${idx}]` },
            { token: "- / *", roleId: "t0.m01.dyn.s1.tok.arith", example: 'p["harga"] - p["modal"]' },
          ],
          executionStepsId: ["t0.m01.dyn.s1.exec1", "t0.m01.dyn.s1.exec2"],
          pitfallWarningId: "t0.m01.dyn.s1.pitfall",
          realWorldUseCaseId: "t0.m01.dyn.s1.usecase",
          staticHints: [
            "t0.m01.dyn.s1.hint1",
            "t0.m01.dyn.s1.hint2",
            "t0.m01.dyn.s1.hint3",
          ],
        },
      ],
    },
  };
};
