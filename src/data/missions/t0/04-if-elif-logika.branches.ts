import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
} from "@/data/types";
import { hashSeed, mulberry32 } from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "../helpers";
import { mission04IfElifLogika } from "./04-if-elif-logika";
import { buildDynamicWarungDataset, formatSeedTag } from "./dynamic-helpers";

const refB2 = `k = kas_harian[0]
total_omzet = k["omzet_tunai"] + k["omzet_qris"]
if total_omzet >= 1000000:
    kategori_hari = "RAMAI"
elif total_omzet >= 800000:
    kategori_hari = "NORMAL"
else:
    kategori_hari = "SEPI"
qris_dominan = k["omzet_qris"] > k["omzet_tunai"]
evaluasi_kas = {
    "tanggal": k["tanggal"],
    "kategori_hari": kategori_hari,
    "qris_dominan": qris_dominan,
}`;

const refB3 = `o = pesanan_kafe[0]
subtotal = o["qty"] * o["harga_satuan"]
if o["status"] != "Lunas":
    diskon_pct = 0
elif subtotal >= 150000:
    diskon_pct = 15
elif subtotal >= 75000 or o["qty"] >= 5:
    diskon_pct = 10
else:
    diskon_pct = 0
total_bayar = subtotal - subtotal * diskon_pct // 100
tagihan = {
    "kode": o["kode_pesanan"],
    "diskon_pct": diskon_pct,
    "total_bayar": total_bayar,
}`;

const refB4 = `s = sku_retail[0]
margin_pct = (s["harga_jual"] - s["harga_beli"]) * 100 // s["harga_jual"]
perlu_restock = not s["status_arsip"] and s["stok"] < 10
if s["status_arsip"]:
    rekomendasi = "HAPUS_DARI_KATALOG"
elif perlu_restock and margin_pct >= 30:
    rekomendasi = "RESTOCK_PRIORITAS"
elif perlu_restock:
    rekomendasi = "RESTOCK_BIASA"
elif margin_pct < 20:
    rekomendasi = "EVALUASI_HARGA"
else:
    rekomendasi = "PERTAHANKAN"
keputusan_sku = {
    "sku": s["sku"],
    "margin_pct": margin_pct,
    "perlu_restock": perlu_restock,
    "rekomendasi": rekomendasi,
}`;

export const mission04Branches: MissionBranchSpec[] = [
  makeDasarBranch(mission04IfElifLogika, "t0.m04.b1.note"),
  makeStaticBranch({
    base: mission04IfElifLogika,
    branchIndex: 2,
    difficultyLabel: "Variasi",
    complexityNoteId: "t0.m04.b2.note",
    titleId: "t0.m04.b2.title",
    subtitleId: "t0.m04.b2.subtitle",
    briefId: "t0.m04.b2.brief",
    starterCode: `k = kas_harian[0]
kategori_hari = ""
evaluasi_kas = {}`,
    gradingSpec: {
      referenceCode: refB2,
      checkTarget: { kind: "variable", name: "evaluasi_kas" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "if / elif / else bertingkat pada omzet",
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal", "omzet_tunai", "omzet_qris"],
      expectedCode: refB2,
      actionHeadlineId: "t0.m04.b2.s1.headline",
      whyOperationId: "t0.m04.b2.s1.why",
      logicDisplay: "omzet ≥ 1.000.000 → RAMAI  |  ≥ 800.000 → NORMAL  |  lainnya → SEPI",
      workedExampleId: "t0.m04.b2.s1.worked",
      tokenExplanations: [
        { token: ">=", roleId: "t0.m04.b2.s1.tok.gte", example: "total_omzet >= 1000000" },
        { token: "elif", roleId: "t0.m04.b2.s1.tok.elif", example: "elif total_omzet >= 800000:" },
        { token: ">", roleId: "t0.m04.b2.s1.tok.gt", example: 'k["omzet_qris"] > k["omzet_tunai"]' },
      ],
      executionStepsId: ["t0.m04.b2.s1.exec1", "t0.m04.b2.s1.exec2"],
      pitfallWarningId: "t0.m04.b2.s1.pitfall",
      realWorldUseCaseId: "t0.m04.b2.s1.usecase",
      staticHints: [
        "t0.m04.b2.s1.hint1",
        "t0.m04.b2.s1.hint2",
        "t0.m04.b2.s1.hint3",
      ],
    },
    tags: ["Percabangan", "Kas Harian", "Klasifikasi"],
  }),
  makeStaticBranch({
    base: mission04IfElifLogika,
    branchIndex: 3,
    difficultyLabel: "Kompleks",
    complexityNoteId: "t0.m04.b3.note",
    titleId: "t0.m04.b3.title",
    subtitleId: "t0.m04.b3.subtitle",
    briefId: "t0.m04.b3.brief",
    datasetId: "kafe-pos",
    starterCode: `o = pesanan_kafe[0]
subtotal = 0
diskon_pct = 0
tagihan = {}`,
    gradingSpec: {
      referenceCode: refB3,
      checkTarget: { kind: "variable", name: "tagihan" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "diskon bertingkat dengan elif & or",
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["kode_pesanan", "qty", "harga_satuan", "status"],
      expectedCode: refB3,
      actionHeadlineId: "t0.m04.b3.s1.headline",
      whyOperationId: "t0.m04.b3.s1.why",
      logicDisplay:
        "batal → 0%  |  subtotal ≥ 150rb → 15%  |  subtotal ≥ 75rb ∨ qty ≥ 5 → 10%  |  lainnya → 0%",
      workedExampleId: "t0.m04.b3.s1.worked",
      tokenExplanations: [
        { token: "!=", roleId: "t0.m04.b3.s1.tok.neq", example: 'o["status"] != "Lunas"' },
        { token: "or", roleId: "t0.m04.b3.s1.tok.or", example: 'subtotal >= 75000 or o["qty"] >= 5' },
        { token: "//", roleId: "t0.m04.b3.s1.tok.floordiv", example: "subtotal * diskon_pct // 100" },
      ],
      executionStepsId: ["t0.m04.b3.s1.exec1", "t0.m04.b3.s1.exec2"],
      pitfallWarningId: "t0.m04.b3.s1.pitfall",
      realWorldUseCaseId: "t0.m04.b3.s1.usecase",
      staticHints: [
        "t0.m04.b3.s1.hint1",
        "t0.m04.b3.s1.hint2",
        "t0.m04.b3.s1.hint3",
      ],
    },
    estimatedMinutes: 7,
    tags: ["Percabangan", "Kafe POS", "Diskon Bertingkat"],
  }),
  makeStaticBranch({
    base: mission04IfElifLogika,
    branchIndex: 4,
    difficultyLabel: "Mastery",
    complexityNoteId: "t0.m04.b4.note",
    titleId: "t0.m04.b4.title",
    subtitleId: "t0.m04.b4.subtitle",
    briefId: "t0.m04.b4.brief",
    datasetId: "toko-retail",
    starterCode: `s = sku_retail[0]
margin_pct = 0
perlu_restock = False
rekomendasi = ""
keputusan_sku = {}`,
    gradingSpec: {
      referenceCode: refB4,
      checkTarget: { kind: "variable", name: "keputusan_sku" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order", "extra_rows"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "rantai elif berprioritas + not / and",
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku", "harga_jual", "harga_beli", "stok", "status_arsip"],
      expectedCode: refB4,
      actionHeadlineId: "t0.m04.b4.s1.headline",
      whyOperationId: "t0.m04.b4.s1.why",
      logicDisplay:
        "arsip → HAPUS  |  restock ∧ margin ≥ 30 → PRIORITAS  |  restock → BIASA  |  margin < 20 → EVALUASI  |  lainnya → PERTAHANKAN",
      workedExampleId: "t0.m04.b4.s1.worked",
      tokenExplanations: [
        { token: "not ... and ...", roleId: "t0.m04.b4.s1.tok.notand", example: 'not s["status_arsip"] and s["stok"] < 10' },
        { token: "elif (urutan)", roleId: "t0.m04.b4.s1.tok.order", example: "elif perlu_restock and margin_pct >= 30:" },
      ],
      executionStepsId: ["t0.m04.b4.s1.exec1", "t0.m04.b4.s1.exec2"],
      pitfallWarningId: "t0.m04.b4.s1.pitfall",
      realWorldUseCaseId: "t0.m04.b4.s1.usecase",
      staticHints: [
        "t0.m04.b4.s1.hint1",
        "t0.m04.b4.s1.hint2",
        "t0.m04.b4.s1.hint3",
      ],
    },
    estimatedMinutes: 8,
    tags: ["Retail", "Percabangan", "Mastery"],
  }),
];

const PROMO_THRESHOLDS = [20, 30, 40, 50] as const;

export const generateDynamic04: DynamicMissionGenerator = (base, baseDataset, seed) => {
  const rng = mulberry32(hashSeed(`m04:${seed}`));
  const idx = Math.floor(rng() * 8);
  const batas = PROMO_THRESHOLDS[Math.floor(rng() * PROMO_THRESHOLDS.length)];
  const seedTag = formatSeedTag(seed);
  const mutatedDataset = buildDynamicWarungDataset(baseDataset, seed);
  const refCode = `p = produk_warung[${idx}]
layak_promo = (p["kategori"] == "Minuman" or p["kategori"] == "Snack") and p["stok"] >= ${batas} and p["aktif"]
if not p["aktif"]:
    status_stok = "NONAKTIF"
elif p["stok"] == 0:
    status_stok = "HABIS"
elif p["stok"] < 20:
    status_stok = "MENIPIS"
else:
    status_stok = "AMAN"
hasil = {"layak_promo": layak_promo, "status_stok": status_stok}`;
  const branchId = `${base.id}__dyn_${seedTag}`;

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex: 5,
    difficultyLabel: "Dinamis",
    complexityNoteId: "t0.m04.dyn.note",
    isDynamic: true,
    seed,
    datasetOverride: mutatedDataset,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.D`,
      titleId: "t0.m04.dyn.title",
      briefId: "t0.m04.dyn.brief",
      starterCode: `p = produk_warung[${idx}]\nhasil = {}`,
      copyParams: { seedTag, idx, batas },
      gradingSpec: {
        ...base.gradingSpec,
        referenceCode: refCode,
      },
      steps: [
        {
          id: `${branchId}-s1`,
          stepNumber: 1,
          kind: "type_code",
          targetConstruct: "if / elif / else & and / or / not",
          targetDatasetVar: "produk_warung",
          targetColumns: ["kategori", "stok", "aktif"],
          expectedCode: refCode,
          actionHeadlineId: "t0.m04.dyn.s1.headline",
          whyOperationId: "t0.m04.dyn.s1.why",
          logicDisplay: `promo = (Minuman ∨ Snack) ∧ stok ≥ ${batas} ∧ aktif`,
          workedExampleId: "t0.m04.dyn.s1.worked",
          tokenExplanations: [
            { token: `>= ${batas}`, roleId: "t0.m04.dyn.s1.tok.batas", example: `p["stok"] >= ${batas}` },
            { token: "( ... or ... )", roleId: "t0.m04.dyn.s1.tok.paren", example: '(p["kategori"] == "Minuman" or p["kategori"] == "Snack")' },
          ],
          executionStepsId: ["t0.m04.dyn.s1.exec1", "t0.m04.dyn.s1.exec2"],
          pitfallWarningId: "t0.m04.dyn.s1.pitfall",
          realWorldUseCaseId: "t0.m04.dyn.s1.usecase",
          staticHints: [
            "t0.m04.dyn.s1.hint1",
            "t0.m04.dyn.s1.hint2",
            "t0.m04.dyn.s1.hint3",
          ],
        },
      ],
    },
  };
};
