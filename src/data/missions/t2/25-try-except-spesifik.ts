import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m25Bundle: CompactMissionBundle = {
  def: {
    id: "t2-25-try-except-spesifik",
    tier: 2,
    moduleCode: "2.5",
    datasetId: "warung-kas",
    title: "Validasi & try / except Spesifik",
    subtitle: "Tangkap ZeroDivisionError / ValueError secara sempit dan hindari bare except:.",
    brief:
      "Tulis fungsi `bagi_aman(a, b)` yang mengembalikan `a / b`, namun bila terjadi `ZeroDivisionError` atau `TypeError` mengembalikan `None`. Dilarang memakai `except:` kosong (*bare except*).",
    starterCode: `def bagi_aman(a, b):\n    return None`,
    refCode: `def bagi_aman(a, b):
    try:
        return a / b
    except (ZeroDivisionError, TypeError):
        return None`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "bagi_aman",
        testCalls: [
          [10, 2],
          [10, 0],
          [9, 3],
          ["10", 2],
        ],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
      forbiddenConstructs: ["hasBareExcept"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "try: return a / b  except (ZeroDivisionError, TypeError): return None",
    construct: "try / except spesifik",
    hint1: "Jangan menulis `except:` tanpa nama tipe exception.",
    hint2: "Sebutkan `(ZeroDivisionError, TypeError)` pada blok `except`.",
    hint3: "Struktur: try: return a / b; except (ZeroDivisionError, TypeError): return None",
    pitfall: "Bare `except:` menelan bug logika tak terduga dan langsung gagal gerbang D4.",
    usecase: "Perhitungan rasio keuangan aman terhadap pembagi nol atau input korup.",
    deepEquation: "except (ZeroDivisionError, TypeError):   vs   except:  (berbahaya!)",
    deepConcept: "Penanganan error yang profesional selalu spesifik. Bare `except:` menyembunyikan `NameError`, `KeyboardInterrupt`, hingga typo kode sehingga debugging menjadi mimpi buruk.",
    deepBad: "try: return a / b\nexcept: return None  # menelan semua error termasuk typo!",
    deepGood: "try: return a / b\nexcept (ZeroDivisionError, TypeError): return None",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.15,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.35,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.try_except_specific", "py.anti_bare_except", "py.defensive_io"],
    estimatedMinutes: 5,
    tags: ["Tier 2", "Exception", "PEP-8"],
  },
  dasarNote: "Dasar: menangkap tuple exception spesifik tanpa bare `except:`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: parsing angka string dengan ValueError.",
      title: "Parser Angka Aman (ValueError)",
      subtitle: "Konversi string kotor menjadi integer atau fallback default tanpa crash.",
      brief:
        "Tulis fungsi `parse_int_aman(teks, default=0)` yang membersihkan spasi serta tanda koma, lalu mencoba `int(...)`. Tangkap `(ValueError, TypeError)` dan kembalikan `default`.",
      starterCode: `def parse_int_aman(teks, default=0):\n    return default`,
      refCode: `def parse_int_aman(teks, default=0):
    try:
        bersih = str(teks).replace(",", "").strip()
        if teks is None:
            return default
        return int(bersih)
    except (ValueError, TypeError):
        return default`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "parse_int_aman",
          testCalls: [
            ["15,000"],
            ["  42  "],
            ["bukan angka", -1],
            [null as unknown as string, 99],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept", "hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "except (ValueError, TypeError): return default",
      construct: "try / except ValueError",
      hint1: "Tangani `teks is None` lebih dulu sebelum memanggil `str(teks)`.",
      hint2: "Tangkap `(ValueError, TypeError)` secara eksplisit.",
      hint3: "Struktur: try: return int(str(teks).replace(',', '').strip()) except (ValueError, TypeError): return default",
      pitfall: "Jangan lupa `str(None)` adalah `'None'`, bukan error — jadi cek `is None` dulu!",
      usecase: "Parsing kolom harga berformat koma dari file CSV eksternal.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: menangkap KeyError saat lookup bersarang.",
      title: "Lookup Aman KeyError pada Payload JSON",
      subtitle: "Ambil payload['total'] dari event aplikasi secara aman dengan try/except KeyError.",
      brief:
        "Iterasi `event_aplikasi`. Gunakan `try / except KeyError` untuk mengambil `ev[\"payload\"][\"total\"]` (fallback `0` bila kunci tidak ada). Simpan ke list `total_per_event` berisi integer.",
      datasetId: "json-events",
      starterCode: `total_per_event = []`,
      refCode: `total_per_event = []
for ev in event_aplikasi:
    try:
        total_per_event.append(ev["payload"]["total"])
    except KeyError:
        total_per_event.append(0)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "total_per_event" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["extra_rows"],
        targetAttempts: 3,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["payload"],
      logicDisplay: "try: ev['payload']['total']  except KeyError: 0",
      construct: "try / except KeyError",
      hint1: "Event `signup` tidak memiliki kunci `total` di dalam `payload`.",
      hint2: "Tangkap `KeyError` secara spesifik dan tambahkan `0` sebagai fallback.",
      hint3: "Struktur: try: acc.append(ev['payload']['total']) except KeyError: acc.append(0)",
      pitfall: "Bare `except:` akan dianggap gagal di gerbang D4.",
      usecase: "Ekstraksi aman log webhook yang skemanya berbeda antar event.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: fungsi hitung margin persen tahan pembagi nol.",
      title: "Rasio Margin Aman dengan try/except/else",
      subtitle: "Gunakan blok lengkap try/except ZeroDivisionError/else pada fungsi rasio.",
      brief:
        "Tulis `margin_persen_aman(harga, modal)` yang mengembalikan `round((harga - modal) / harga * 100, 2)` ketika `harga != 0`, atau `0.0` jika memicu `ZeroDivisionError` atau `TypeError`.",
      starterCode: `def margin_persen_aman(harga, modal):\n    return 0.0`,
      refCode: `def margin_persen_aman(harga, modal):
    try:
        rasio = (harga - modal) / harga
    except (ZeroDivisionError, TypeError):
        return 0.0
    else:
        return round(rasio * 100, 2)`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "margin_persen_aman",
          testCalls: [
            [10000, 4000],
            [0, 5000],
            [25000, 10000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga", "modal"],
      logicDisplay: "try: rasio = ...  except (ZeroDivisionError, TypeError): return 0.0  else: return round(...)",
      construct: "try / except / else",
      hint1: "Jaga operasi pembagian di dalam blok `try`.",
      hint2: "Letakkan `round(rasio * 100, 2)` di blok `else` agar hanya baris pembagian yang diawasi.",
      hint3: "Struktur: try: rasio = (h - m) / h  except (ZeroDivisionError, TypeError): return 0.0  else: return round(rasio * 100, 2)",
      pitfall: "Jangan menangkap `Exception` umum atau bare `except:`.",
      usecase: "KPI margin produk otomatis yang aman terhadap SKU bonus berharga Rp 0.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan nilai fallback {{fallback}}.",
    title: "Bagi Aman fallback={{fallback}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis `bagi_aman(a, b)` yang menangkap `(ZeroDivisionError, TypeError)` dan mengembalikan `{{fallback}}`.",
    construct: "try / except spesifik",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan fallback `{{fallback}}` dan hindari bare `except:`.",
    usecase: "Wrapper aritmetika aman pada API analitik.",
    hint1: "Gunakan tuple `(ZeroDivisionError, TypeError)`.",
    hint2: "Kembalikan `{{fallback}}` di blok `except`.",
    hint3: "Struktur: try: return a / b except (ZeroDivisionError, TypeError): return {{fallback}}",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m25:${seed}`));
      const fallback = [0, -1][Math.floor(rng() * 2)];
      return {
        params: { fallback },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def bagi_aman(a, b):\n    return ${fallback}`,
        refCode: `def bagi_aman(a, b):
    try:
        return a / b
    except (ZeroDivisionError, TypeError):
        return ${fallback}`,
        logicDisplay: `except (ZeroDivisionError, TypeError): return ${fallback}`,
      };
    },
  },
};
