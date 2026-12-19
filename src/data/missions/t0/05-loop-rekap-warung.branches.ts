import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
} from "@/data/types";
import { hashSeed, mulberry32 } from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "../helpers";
import { mission05LoopRekapWarung } from "./05-loop-rekap-warung";
import { buildDynamicWarungDataset, formatSeedTag } from "./dynamic-helpers";

const refB2 = `total_qty = 0
jumlah_qris = 0
total_diskon = 0
for t in transaksi_warung:
    total_qty += t["qty"]
    total_diskon += t["qty"] * t["diskon_unit"]
    if t["metode_bayar"] == "QRIS":
        jumlah_qris += 1
rekap_transaksi = {
    "jumlah_transaksi": len(transaksi_warung),
    "total_qty": total_qty,
    "jumlah_qris": jumlah_qris,
    "total_diskon": total_diskon,
}`;

const refB3 = `netto_lunas = []
jumlah_batal = 0
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        netto = o["qty"] * (o["harga_satuan"] - o["diskon_unit"])
        netto_lunas.append(netto)
    else:
        jumlah_batal += 1
total_lunas = sum(netto_lunas)
rekap_kafe = {
    "jumlah_lunas": len(netto_lunas),
    "jumlah_batal": jumlah_batal,
    "total_lunas": total_lunas,
    "max_pesanan": max(netto_lunas),
    "rata_lunas": total_lunas / len(netto_lunas),
}`;

const refB4 = `nilai_modal = 0
nilai_jual = 0
margin_list = []
stok_menipis = 0
for s in sku_retail:
    if not s["status_arsip"]:
        nilai_modal += s["stok"] * s["harga_beli"]
        nilai_jual += s["stok"] * s["harga_jual"]
        margin_list.append(s["harga_jual"] - s["harga_beli"])
        if s["stok"] < 10:
            stok_menipis += 1
ringkasan_stok_aktif = {
    "jumlah_sku_aktif": len(margin_list),
    "stok_menipis": stok_menipis,
    "nilai_modal": nilai_modal,
    "nilai_jual": nilai_jual,
    "estimasi_laba": nilai_jual - nilai_modal,
    "margin_tertinggi": max(margin_list),
}`;

export const mission05Branches: MissionBranchSpec[] = [
  makeDasarBranch(mission05LoopRekapWarung, "t0.m05.b1.note"),
  makeStaticBranch({
    base: mission05LoopRekapWarung,
    branchIndex: 2,
    difficultyLabel: "Variasi",
    complexityNoteId: "t0.m05.b2.note",
    titleId: "t0.m05.b2.title",
    subtitleId: "t0.m05.b2.subtitle",
    briefId: "t0.m05.b2.brief",
    starterCode: `total_qty = 0
jumlah_qris = 0
total_diskon = 0
rekap_transaksi = {}`,
    gradingSpec: {
      referenceCode: refB2,
      checkTarget: { kind: "variable", name: "rekap_transaksi" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:len"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "for loop + if pencacah + len()",
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["qty", "diskon_unit", "metode_bayar"],
      expectedCode: refB2,
      actionHeadlineId: "t0.m05.b2.s1.headline",
      whyOperationId: "t0.m05.b2.s1.why",
      logicDisplay:
        "qty = Σ qtyᵢ  |  diskon = Σ (qtyᵢ × diskonᵢ)  |  qris = #{metode == 'QRIS'}",
      workedExampleId: "t0.m05.b2.s1.worked",
      tokenExplanations: [
        { token: "for t in transaksi_warung:", roleId: "t0.m05.b2.s1.tok.for", example: "for t in transaksi_warung:" },
        { token: 'if t["metode_bayar"] == "QRIS":', roleId: "t0.m05.b2.s1.tok.if", example: "jumlah_qris += 1" },
        { token: "len()", roleId: "t0.m05.b2.s1.tok.len", example: "len(transaksi_warung)" },
      ],
      executionStepsId: ["t0.m05.b2.s1.exec1", "t0.m05.b2.s1.exec2"],
      pitfallWarningId: "t0.m05.b2.s1.pitfall",
      realWorldUseCaseId: "t0.m05.b2.s1.usecase",
      staticHints: [
        "t0.m05.b2.s1.hint1",
        "t0.m05.b2.s1.hint2",
        "t0.m05.b2.s1.hint3",
      ],
    },
    tags: ["Perulangan", "Warung", "QRIS"],
  }),
  makeStaticBranch({
    base: mission05LoopRekapWarung,
    branchIndex: 3,
    difficultyLabel: "Kompleks",
    complexityNoteId: "t0.m05.b3.note",
    titleId: "t0.m05.b3.title",
    subtitleId: "t0.m05.b3.subtitle",
    briefId: "t0.m05.b3.brief",
    datasetId: "kafe-pos",
    starterCode: `netto_lunas = []
jumlah_batal = 0
rekap_kafe = {}`,
    gradingSpec: {
      referenceCode: refB3,
      checkTarget: { kind: "variable", name: "rekap_kafe" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:sum", "call:len", "call:max"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "for + filter Lunas/Batal + sum/len/max",
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["qty", "harga_satuan", "diskon_unit", "status"],
      expectedCode: refB3,
      actionHeadlineId: "t0.m05.b3.s1.headline",
      whyOperationId: "t0.m05.b3.s1.why",
      logicDisplay:
        "nettoᵢ = qtyᵢ × (hargaᵢ − diskonᵢ) untuk status Lunas  |  rata = sum / len",
      workedExampleId: "t0.m05.b3.s1.worked",
      tokenExplanations: [
        { token: 'if o["status"] == "Lunas":', roleId: "t0.m05.b3.s1.tok.filter", example: 'if o["status"] == "Lunas":' },
        { token: ".append()", roleId: "t0.m05.b3.s1.tok.append", example: "netto_lunas.append(netto)" },
        { token: "sum / len / max", roleId: "t0.m05.b3.s1.tok.agg", example: "max(netto_lunas)" },
      ],
      executionStepsId: ["t0.m05.b3.s1.exec1", "t0.m05.b3.s1.exec2"],
      pitfallWarningId: "t0.m05.b3.s1.pitfall",
      realWorldUseCaseId: "t0.m05.b3.s1.usecase",
      staticHints: [
        "t0.m05.b3.s1.hint1",
        "t0.m05.b3.s1.hint2",
        "t0.m05.b3.s1.hint3",
      ],
    },
    estimatedMinutes: 11,
    tags: ["Perulangan", "Kafe POS", "Filter"],
  }),
  makeStaticBranch({
    base: mission05LoopRekapWarung,
    branchIndex: 4,
    difficultyLabel: "Mastery",
    complexityNoteId: "t0.m05.b4.note",
    titleId: "t0.m05.b4.title",
    subtitleId: "t0.m05.b4.subtitle",
    briefId: "t0.m05.b4.brief",
    datasetId: "toko-retail",
    starterCode: `nilai_modal = 0
nilai_jual = 0
margin_list = []
stok_menipis = 0
ringkasan_stok_aktif = {}`,
    gradingSpec: {
      referenceCode: refB4,
      checkTarget: { kind: "variable", name: "ringkasan_stok_aktif" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:len", "call:max"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    step: {
      kind: "type_code",
      targetConstruct: "for + guard arsip + akumulasi ganda",
      targetDatasetVar: "sku_retail",
      targetColumns: ["harga_jual", "harga_beli", "stok", "status_arsip"],
      expectedCode: refB4,
      actionHeadlineId: "t0.m05.b4.s1.headline",
      whyOperationId: "t0.m05.b4.s1.why",
      logicDisplay:
        "aktif: ¬arsip  |  laba = Σ(stok × jual) − Σ(stok × beli)  |  menipis = #{stok < 10}",
      workedExampleId: "t0.m05.b4.s1.worked",
      tokenExplanations: [
        { token: 'if not s["status_arsip"]:', roleId: "t0.m05.b4.s1.tok.guard", example: 'if not s["status_arsip"]:' },
        { token: 'if s["stok"] < 10:', roleId: "t0.m05.b4.s1.tok.nested", example: "stok_menipis += 1" },
      ],
      executionStepsId: ["t0.m05.b4.s1.exec1", "t0.m05.b4.s1.exec2"],
      pitfallWarningId: "t0.m05.b4.s1.pitfall",
      realWorldUseCaseId: "t0.m05.b4.s1.usecase",
      staticHints: [
        "t0.m05.b4.s1.hint1",
        "t0.m05.b4.s1.hint2",
        "t0.m05.b4.s1.hint3",
      ],
    },
    estimatedMinutes: 12,
    tags: ["Retail", "Mastery", "Valuasi Stok"],
  }),
];

const RAMAI_THRESHOLDS = [850000, 900000, 950000, 1000000] as const;

export const generateDynamic05: DynamicMissionGenerator = (base, baseDataset, seed) => {
  const rng = mulberry32(hashSeed(`m05:${seed}`));
  const batasRamai = RAMAI_THRESHOLDS[Math.floor(rng() * RAMAI_THRESHOLDS.length)];
  const seedTag = formatSeedTag(seed);
  const mutatedDataset = buildDynamicWarungDataset(baseDataset, seed);

  const refCode = `total_omzet = 0
omzet_harian = []
biaya_harian = []
hari_ramai = 0
for k in kas_harian:
    omzet = k["omzet_tunai"] + k["omzet_qris"]
    total_omzet += omzet
    omzet_harian.append(omzet)
    biaya_harian.append(k["biaya_ops"])
    if omzet >= ${batasRamai}:
        hari_ramai += 1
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
    "hari_ramai": hari_ramai,
}`;

  const branchId = `${base.id}__dyn_${seedTag}`;

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex: 5,
    difficultyLabel: "Dinamis",
    complexityNoteId: "t0.m05.dyn.note",
    isDynamic: true,
    seed,
    datasetOverride: mutatedDataset,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.D`,
      titleId: "t0.m05.dyn.title",
      briefId: "t0.m05.dyn.brief",
      starterCode: `total_omzet = 0
omzet_harian = []
biaya_harian = []
hari_ramai = 0
rekap_warung = {}`,
      copyParams: { seedTag, batasRamai },
      gradingSpec: {
        ...base.gradingSpec,
        referenceCode: refCode,
      },
      steps: [
        {
          id: `${branchId}-s1`,
          stepNumber: 1,
          kind: "type_code",
          targetConstruct: "for loop + akumulator + sum/len/min/max",
          targetDatasetVar: "kas_harian",
          targetColumns: ["omzet_tunai", "omzet_qris", "biaya_ops"],
          expectedCode: refCode,
          actionHeadlineId: "t0.m05.dyn.s1.headline",
          whyOperationId: "t0.m05.dyn.s1.why",
          logicDisplay: `total = Σ (tunai + qris)  |  hari_ramai = #{omzet ≥ ${batasRamai}}`,
          workedExampleId: "t0.m05.dyn.s1.worked",
          tokenExplanations: [
            { token: "for k in kas_harian:", roleId: "t0.m05.dyn.s1.tok.for", example: "for k in kas_harian:" },
            { token: `>= ${batasRamai}`, roleId: "t0.m05.dyn.s1.tok.batas", example: `if omzet >= ${batasRamai}:` },
          ],
          executionStepsId: ["t0.m05.dyn.s1.exec1", "t0.m05.dyn.s1.exec2"],
          pitfallWarningId: "t0.m05.dyn.s1.pitfall",
          realWorldUseCaseId: "t0.m05.dyn.s1.usecase",
          staticHints: [
            "t0.m05.dyn.s1.hint1",
            "t0.m05.dyn.s1.hint2",
            "t0.m05.dyn.s1.hint3",
          ],
        },
      ],
    },
  };
};
