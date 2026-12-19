import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m56Bundle: CompactMissionBundle = {
  def: {
    id: "t5-56-kontrak-defensif-invarian",
    tier: 5,
    moduleCode: "5.6",
    datasetId: "toko-retail",
    title: "Kontrak Defensif, Custom Exception & Sanitasi Path",
    subtitle: "Cegah path traversal dan validasi invarian data menggunakan custom exception.",
    brief:
      "Tulis fungsi `sanitasi_nama_file(nama)` yang menolak input kosong, `'..'`, `'/'`, atau `'\\\\'` dengan melempar `ValueError`, lalu mengembalikan nama ter-strip bila aman. Tangani juga pembungkus `cek_file_aman(nama)` yang mengembalikan `True` bila valid dan `False` bila memicu `ValueError`.",
    starterCode: `def sanitasi_nama_file(nama):\n    return nama\n\ndef cek_file_aman(nama):\n    return False`,
    refCode: `def sanitasi_nama_file(nama):
    if not isinstance(nama, str) or not nama.strip():
        raise ValueError("Empty filename")
    bersih = nama.strip()
    if ".." in bersih or "/" in bersih or "\\\\" in bersih:
        raise ValueError("Path traversal blocked")
    return bersih

def cek_file_aman(nama):
    try:
        sanitasi_nama_file(nama)
        return True
    except ValueError:
        return False`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "cek_file_aman",
        testCalls: [
          ["laporan_2026.csv"],
          ["../etc/passwd"],
          ["sub/file.py"],
          ["   "],
          ["dir\\\\secret.txt"],
        ],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
      forbiddenConstructs: ["hasBareExcept"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "sku_retail",
    targetColumns: ["sku"],
    logicDisplay: 'tolak "..", "/", "\\" → ValueError (anti path traversal)',
    construct: "defensive validation + ValueError",
    hint1: "Tolak string kosong serta pola traversal `..`, `/`, atau `\\` dengan `raise ValueError(...)`.",
    hint2: "Di `cek_file_aman`, tangkap `ValueError` secara spesifik (jangan bare `except:`).",
    hint3: "Struktur: if '..' in bersih or '/' in bersih or '\\\\' in bersih: raise ValueError(...)",
    pitfall: "Hanya mengecek `startswith('/')` meloloskan `../secret` yang tetap berbahaya.",
    usecase: "Keamanan fitur unggah/ekspor berkas `.py`/`.ipynb`/`.csv` di aplikasi web.",
    deepEquation: "valid(s) ⇔ s non-empty ∧ '..' ∉ s ∧ '/' ∉ s ∧ '\\' ∉ s",
    deepConcept: "Pemrograman defensif memeriksa asumsi di batas sistem (*fail fast*) dengan exception eksplisit agar payload berbahaya atau korup tidak pernah menembus lapisan inti.",
    deepBad: "open('/uploads/' + user_name)  # rentan ../../etc/passwd!",
    deepGood: "if '..' in name or '/' in name or '\\\\' in name: raise ValueError(...)",
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.15,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.45,
      speedShortcuts: 0.0,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.defensive_contracts", "py.path_sanitization", "py.custom_exception"],
    estimatedMinutes: 6,
    tags: ["Tier 5", "Security", "Contracts"],
  },
  dasarNote: "Dasar: sanitasi nama berkas anti path traversal dengan `ValueError` eksplisit.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: custom exception SaldoTidakCukupError pada penarikan kas.",
      title: "Custom Exception untuk Aturan Bisnis",
      subtitle: "Definisikan subclass Exception khusus untuk kegagalan domain.",
      brief:
        "Buat class `SaldoTidakCukupError(Exception)`. Tulis `tarik_saldo(saldo, jumlah)` yang melempar `SaldoTidakCukupError` bila `jumlah > saldo` dan `ValueError` bila `jumlah <= 0`. Di helper `hasil_tarik(saldo, jumlah)`, kembalikan angka saldo baru, `\"SALDO_KURANG\"`, atau `\"JUMLAH_INVALID\"`.",
      starterCode: `class SaldoTidakCukupError(Exception):\n    pass\ndef hasil_tarik(saldo, jumlah):\n    return None`,
      refCode: `class SaldoTidakCukupError(Exception):
    pass

def tarik_saldo(saldo, jumlah):
    if jumlah <= 0:
        raise ValueError("Invalid amount")
    if jumlah > saldo:
        raise SaldoTidakCukupError("Insufficient balance")
    return saldo - jumlah

def hasil_tarik(saldo, jumlah):
    try:
        return tarik_saldo(saldo, jumlah)
    except SaldoTidakCukupError:
        return "SALDO_KURANG"
    except ValueError:
        return "JUMLAH_INVALID"`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "hasil_tarik",
          testCalls: [
            [100000, 40000],
            [50000, 80000],
            [50000, -1000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasClassDef", "hasFunctionDef", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["harga_jual"],
      logicDisplay: "class SaldoTidakCukupError(Exception) → except spesifik",
      construct: "custom Exception subclass",
      hint1: "Buat `class SaldoTidakCukupError(Exception): pass`.",
      hint2: "Tangkap kedua exception di blok `except` terpisah agar pesan error jelas.",
      hint3: "Struktur: except SaldoTidakCukupError: return 'SALDO_KURANG' except ValueError: return 'JUMLAH_INVALID'",
      pitfall: "Melempar `Exception('msg')` generik memaksa caller mem-parse string error.",
      usecase: "Penanganan error bisnis eksplisit di aplikasi fintech/dompet digital.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: validator kontrak skema payload dict.",
      title: "Validator Kontrak Skema Record Transaksi",
      subtitle: "Pastikan semua kunci wajib ada dan qty/harga positif.",
      brief:
        "Tulis `validasi_transaksi(row)` yang mengembalikan `True` hanya jika `row` adalah `dict` dengan kunci `\"sku\"` (str tak kosong), `\"qty\"` (int > 0), dan `\"harga\"` (int >= 0). Periksa `not isinstance(v, bool)` agar `True` tidak dianggap integer `1`!",
      starterCode: `def validasi_transaksi(row):\n    return False`,
      refCode: `def validasi_transaksi(row):
    if not isinstance(row, dict):
        return False
    sku = row.get("sku")
    qty = row.get("qty")
    harga = row.get("harga")
    if not isinstance(sku, str) or not sku.strip():
        return False
    if not isinstance(qty, int) or isinstance(qty, bool) or qty <= 0:
        return False
    if not isinstance(harga, int) or isinstance(harga, bool) or harga < 0:
        return False
    return True`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "validasi_transaksi",
          testCalls: [
            [{ sku: "WRG-01", qty: 2, harga: 8000 }],
            [{ sku: "", qty: 2, harga: 8000 }],
            [{ sku: "WRG-01", qty: true, harga: 8000 }],
            [{ sku: "WRG-01", qty: 0, harga: 8000 }],
            ["bukan dict"],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "call:isinstance"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku", "harga_jual"],
      logicDisplay: "isinstance(qty, int) and not isinstance(qty, bool) and qty > 0",
      construct: "schema contract + bool-is-int guard",
      hint1: "Di Python, `bool` adalah subclass dari `int`, jadi `isinstance(True, int)` bernilai `True`!",
      hint2: "Tambahkan `not isinstance(qty, bool)` dan periksa tipe `sku` serta `dict`.",
      hint3: "Struktur: if not isinstance(qty, int) or isinstance(qty, bool) or qty <= 0: return False",
      pitfall: "Melewatkan guard `isinstance(x, bool)` meloloskan `qty=True` sebagai angka `1`.",
      usecase: "Validasi payload API sebelum masuk ke database atau pipeline analitik.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: sanitasi karakter kontrol dan newline pada header ekspor CSV.",
      title: "Sanitasi Injeksi Formula CSV (=, +, -, @)",
      subtitle: "Netralkan nilai string berbahaya yang diawali karakter formula spreadsheet.",
      brief:
        "Tulis `amankan_sel_csv(val)`: jika `val` adalah `str` yang setelah `.lstrip()` diawali `=`, `+`, `-`, atau `@`, tambahkan awalan tanda kutip tunggal `'`. Jika bukan string, kembalikan `str(val)`.",
      starterCode: `def amankan_sel_csv(val):\n    return str(val)`,
      refCode: `def amankan_sel_csv(val):
    if not isinstance(val, str):
        return str(val)
    stripped = val.lstrip()
    if stripped and stripped[0] in ("=", "+", "-", "@"):
        return "'" + val
    return val`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "amankan_sel_csv",
          testCalls: [
            ["=CMD('calc')"],
            ["+1+2"],
            ["Kopi Tubruk"],
            [15000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "call:isinstance"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["nama_barang"],
      logicDisplay: "if s.lstrip()[0] in ('=','+','-','@'): return \"'\" + s",
      construct: "CSV formula injection guard",
      hint1: "Gunakan `.lstrip()` untuk menangkap spasi tersembunyi sebelum tanda `=`.",
      hint2: "Periksa `stripped and stripped[0] in ('=', '+', '-', '@')`.",
      hint3: "Struktur: if stripped and stripped[0] in ('=', '+', '-', '@'): return \"'\" + val",
      pitfall: "Tidak mengecek `stripped` kosong dapat memicu `IndexError` pada string spasi.",
      usecase: "Melindungi file ekspor CSV laporan keuangan dari serangan formula injection.",
    },
  ],
  dynamic: {
    note: "Skenario sanitasi dinamis ({{seedTag}}) menolak pola terlarang.",
    title: "Cek Keamanan Berkas (Dinamis #{{seedTag}})",
    brief:
      "Dataset retail diacak ({{seedTag}}). Tulis `cek_file_aman(nama)` yang menolak traversal `..`, `/`, `\\\\`, dan string kosong.",
    construct: "defensive path check",
    targetDatasetVar: "sku_retail",
    targetColumns: ["sku"],
    pitfall: "Tangkap `ValueError` secara spesifik.",
    usecase: "Validasi nama ekspor notebook/laporan.",
    hint1: "Periksa `..`, `/`, dan `\\`.",
    hint2: "Kembalikan `True` bila valid, `False` bila invalid.",
    hint3: "Struktur: try: sanitasi_nama_file(nama); return True except ValueError: return False",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: { seedLen: seed.length },
        datasetOverride: ds,
        starterCode: `def cek_file_aman(nama):\n    return False`,
        refCode: `def sanitasi_nama_file(nama):
    if not isinstance(nama, str) or not nama.strip():
        raise ValueError("Empty filename")
    bersih = nama.strip()
    if ".." in bersih or "/" in bersih or "\\\\" in bersih:
        raise ValueError("Path traversal blocked")
    return bersih

def cek_file_aman(nama):
    try:
        sanitasi_nama_file(nama)
        return True
    except ValueError:
        return False`,
        logicDisplay: "anti traversal guard",
      };
    },
  },
};
