/**
 * Indonesian diagnostic, Sensei hint, Execution X-Ray, and Structure Preview copy keyed by engine code.
 */
export const DIAGNOSTIC_COPY: Record<string, string> = {
  // D1 — Output / Return / DataFrame Equivalence
  D1_EMPTY_CODE:
    "Kode Python masih kosong. Tulis skrip atau fungsi terlebih dahulu lalu jalankan.",
  D1_BLOCKED:
    "Skrip ditolak oleh penjaga keamanan sandbox ({{reason}}).",
  D1_REFERENCE_ERROR:
    "Kesalahan internal pada skrip referensi ({{reason}}).",
  D1_TIMEOUT:
    "Eksekusi melebihi batas waktu atau langkah loop ({{durationMs}} ms). Periksa kondisi loop agar tidak berjalan tak terbatas.",
  D1_SYNTAX_ERROR:
    "Kesalahan sintaks Python pada baris {{lineno}}, kolom {{colOffset}}: {{message}}.",
  D1_RUNTIME_ERROR:
    "CPython mengembalikan galat {{type}} pada baris {{lineno}}: {{message}}.",
  D1_STDOUT_MISMATCH:
    "Keluaran print/stdout belum sesuai dengan hasil yang diharapkan misi.",
  D1_TYPE_MISMATCH:
    "Tipe nilai hasil belum cocok: diharapkan {{expectedType}}, namun menghasilkan {{actualType}}.",
  D1_VALUE_MISMATCH:
    "Nilai hasil belum cocok dengan keluaran yang diminta misi. Periksa rumus, kondisi, atau kunci akses datanya.",
  D1_EXPECTED_DATAFRAME:
    "Misi mengharapkan objek pandas DataFrame, tetapi skrip menghasilkan {{actualType}}.",
  D1_CALLABLE_MISMATCH:
    "Fungsi tidak mengembalikan hasil yang diharapkan atau gagal saat dipanggil pada uji kasus.",
  D1_DATAFRAME_COLUMN_COUNT_MISMATCH:
    "Jumlah kolom DataFrame belum sesuai: diharapkan {{expectedCount}} kolom, hasilmu {{actualCount}} kolom.",
  D1_DATAFRAME_COLUMN_MISMATCH:
    "Nama kolom DataFrame belum sesuai: diharapkan ({{expectedColumns}}), hasilmu ({{actualColumns}}).",
  D1_DATAFRAME_COLUMN_ORDER_MISMATCH:
    "Urutan kolom DataFrame belum sesuai: diharapkan ({{expectedColumns}}), hasilmu ({{actualColumns}}).",
  D1_DATAFRAME_ROW_COUNT_MISMATCH:
    "Jumlah baris DataFrame belum cocok: diharapkan {{expectedRows}} baris, hasilmu {{actualRows}} baris.",
  D1_ORDER_MISMATCH:
    "Isi data sudah lengkap, tetapi urutannya belum sesuai pada indeks ke-{{rowIndex}}. Periksa pengurutan dan tie-breaker.",
  D1_ROW_VALUE_MISMATCH:
    "Isi nilai pada baris DataFrame belum cocok dengan permintaan misi. Periksa filter, agregasi, atau perhitungan kolom.",
  D1_HIDDEN_SEED_FAILED:
    "Skrip lolos di data awal, namun gagal pada uji dataset tersembunyi ({{seedKind}}). Pastikan logika tidak di-hardcode dan aman terhadap data acak/kosong/kotor.",
  D1_STATE_CHECK_ERROR:
    "Pemeriksaan kondisi variabel #{{checkIndex}} gagal dieksekusi.",
  D1_STATE_CHECK_MISMATCH:
    "Kondisi akhir pada pemeriksaan #{{checkIndex}} belum sesuai dengan hasil yang diharapkan.",

  // D2 — AST Structure & Anti-Hardcode
  D2_PARSE_FAILED:
    "Parser AST CPython gagal membaca struktur kode. Periksa tanda kurung, titik dua (:), indentasi, atau kutip yang belum ditutup.",
  D2_ONLY_CONSTANTS_HARDCODE:
    "Terdeteksi nilai konstanta/hardcode tanpa membaca variabel dataset. Hitung langsung dari variabel sumber yang tersedia.",
  D2_MISSING_DATASET_REF:
    "Skrip belum merujuk ke variabel dataset yang tersedia di lingkungan latihan.",
  D2_MISSING_CALLABLE_DEF:
    "Misi mengharapkan definisi fungsi `def {{name}}(...)`, tetapi definisi fungsi belum ditemukan.",
  D2_MISSING_REQUIRED_CONSTRUCT:
    "Skrip belum menggunakan konstruksi atau fungsi Python yang diwajibkan misi ({{construct}}).",
  D2_FORBIDDEN_CONSTRUCT:
    "Skrip menggunakan konstruksi yang dilarang pada misi ini ({{construct}}).",

  // D3 — Input-Shape, Order & Non-Mutation Invariance
  D3_SKIPPED_SYNTAX_ERROR:
    "Uji invariansi dilewati karena kode masih memiliki kesalahan sintaks.",
  D3_INPUT_MUTATED:
    "Skrip memodifikasi data masukan `{{target}}` secara in-place. Buat salinan baru (.copy() / list baru) agar data sumber tetap utuh.",
  D3_REFERENCE_ERROR:
    "Kesalahan referensi saat uji invariansi {{seedKind}}.",
  D3_ORDER_NOT_INVARIANT:
    "Hasil berubah saat urutan data masukan diacak ({{seedKind}}). Pastikan logika atau pengurutan bersifat deterministik.",
  D3_FANOUT_NOT_INVARIANT:
    "Terdeteksi masalah fan-out / duplikasi saat data relasi bertambah ({{seedKind}}). Pre-agregasikan atau deduplikasi sebelum menggabungkan data.",

  // D4 — Pythonic Hygiene & PEP-8 Idioms
  D4_PARSE_FAILED:
    "Pemeriksaan kebersihan PEP-8 dilewati karena parser belum dapat membaca AST.",
  D4_BARE_EXCEPT:
    "Hindari `except:` polos karena menangkap semua sinyal sistem. Tangkap tipe error spesifik (mis. `ValueError`, `KeyError`).",
  D4_MUTABLE_DEFAULT:
    "Bahaya mutable default argument (`def f(x=[])`): gunakan `None` sebagai default lalu inisialisasi di dalam fungsi.",
  D4_EQ_NONE:
    "Gunakan `is None` atau `is not None` untuk memeriksa None, bukan operator `== None` atau `!= None`.",
  D4_NAN_EQUALITY:
    "Perbandingan `x == float('nan')` selalu bernilai False. Gunakan `math.isnan(x)` atau `pd.isna(x)`.",
  D4_RANGE_LEN:
    "Hindari `for i in range(len(...))`: gunakan iterasi langsung (`for item in ...`) atau `enumerate(...)` agar lebih Pythonic.",
  D4_SHADOWED_BUILTIN:
    "Hindari menimpa nama fungsi bawaan Python (`{{names}}`). Pilih nama variabel yang lebih spesifik.",
  D4_DEEP_IF:
    "Percabangan `if` bersarang terlalu dalam ({{depth}} tingkat). Sederhanakan dengan early return atau kombinasi kondisi.",

  // D5 — Complexity & Vectorization
  D5_STAGE3_HINT_CAP:
    "Bantuan Tahap 3 (kerangka kode) digunakan, sehingga maksimal bintang pada percobaan ini adalah ★2. Coba selesaikan ulang tanpa Tahap 3 untuk meraih ★3!",
  D5_ATTEMPTS_OVER_TARGET:
    "Jumlah percobaan ({{attempts}}) melebihi target ideal ({{targetAttempts}}).",
  D5_FORBID_ITERROWS:
    "Hindari `.iterrows()` pada tugas vektorisasi pandas — gunakan operasi kolom vektor atau `.agg()` / `.merge()`.",
  D5_METRICS_UNAVAILABLE:
    "Profil efisiensi belum dapat dihitung sebelum jawaban lulus uji kebenaran D1.",
  D5_OP_BUDGET_EXCEEDED:
    "Jumlah langkah eksekusi ({{userOpCount}}) melebihi anggaran efisiensi referensi.",
  D5_COMPLEXITY_GROWTH_EXCEEDED:
    "Pertumbuhan langkah/waktu saat ukuran data membesar ({{growthRatio}}x) melebihi batas {{maxGrowthRatio}}x — periksa potensi kompleksitas O(n^2).",

  // Sensei Socratic Hint Ladder
  SENSEI_S1_SYNTAX:
    "Ada kesalahan sintaks di sekitar baris {{lineno}}, kolom {{colOffset}}. Periksa titik dua (:), indentasi, tanda kurung, atau kutip.",
  SENSEI_S1_ANTI_HARDCODE:
    "Jangan mengetik angka atau teks hasil secara manual! Baca data dari variabel dataset lalu hitung memakai ekspresi Python.",
  SENSEI_S1_NONE_NAN:
    "Waspada nilai None atau NaN! Gunakan `is None` / `pd.isna()` / fallback aman sebelum memanggil metode string atau aritmetika.",
  SENSEI_S1_IS_NONE:
    "Di Python, periksa nilai kosong dengan `is None` atau `is not None`, bukan `== None`.",
  SENSEI_S1_MUTABLE_DEFAULT:
    "Jangan taruh list/dict kosong langsung sebagai default parameter fungsi — gunakan `None` lalu buat di dalam fungsi.",
  SENSEI_S1_SPECIFIC_EXCEPT:
    "Tangkap pengecualian secara spesifik (mis. `except ValueError:`), hindari `except:` polos.",
  SENSEI_S1_SHADOWED_BUILTIN:
    "Variabel `{{name}}` menimpa fungsi bawaan Python! Ganti namanya agar fungsi asli tetap bisa dipanggil.",
  SENSEI_S1_ENUMERATE:
    "Iterasi koleksi langsung dengan `for item in data:` atau `enumerate(data)`, tanpa `range(len(data))`.",
  SENSEI_S1_FLAT_CONDITIONS:
    "Percabangan `if` terlalu bersarang; pecah dengan `elif` datar atau kondisi logika gabungan.",
  SENSEI_S1_PRESERVE_INPUTS:
    "Jangan ubah koleksi atau DataFrame masukan secara langsung — buat salinan atau objek hasil baru.",
  SENSEI_S1_FANOUT:
    "Penggabungan data menggandakan baris (fan-out). Lakukan agregasi per kunci lebih dulu sebelum digabung.",
  SENSEI_S1_DETERMINISTIC_ORDER:
    "Urutan keluaran belum deterministik. Pastikan pengurutan memakai kunci yang stabil dan tie-breaker unik.",
  SENSEI_S1_COMPLEXITY_VECTORIZE:
    "Pendekatanmu masih lambat saat data membesar. Manfaatkan lookup `dict`/`set` O(1) atau vektorisasi `pandas`.",
  SENSEI_S1_MISSING_CONSTRUCT:
    "Perhatikan konstruksi atau fungsi Python yang wajib digunakan pada misi ini ({{construct}}).",
  SENSEI_S1_DATAFRAME_SHAPE:
    "Bentuk atau nama kolom DataFrame hasil belum sesuai dengan spesifikasi misi.",
  SENSEI_S1_EMPTY_START:
    "Mulai dengan membaca variabel dataset sumber lalu susun bagian {{focus}} langkah demi langkah.",
  SENSEI_S1_CHECK_LOGIC:
    "Periksa kembali logika bagian {{focus}} — cek rumus, tanda kurung prioritas, serta nama variabel/key target.",
  SENSEI_S2_STRUCTURE_AND_METHODS:
    "Struktur kunci yang dibutuhkan: [{{constructs}}] (belum ada: {{missingConstructs}}). Fungsi/metode yang dipakai: [{{methods}}] (belum ada: {{missingMethods}}).",
  SENSEI_S3_SKELETON_TEMPLATE:
    "Kerangka struktur Python (ganti bagian bertanda ❬...❭ sesuai variabel & logika misi):\n{{template}}",

  // Execution X-Ray Explanations
  "xray.line": "CPython mengeksekusi baris kode pada frame aktif.",
  "xray.call": "CPython membuat stack frame baru saat memanggil fungsi.",
  "xray.return": "Fungsi selesai dan mengembalikan nilai ke pemanggil.",
  "xray.exception": "Pengecualian dilempar pada baris ini dan ditelusuri stack-nya.",
  "xray.dataframe_transform": "Transformasi DataFrame menghasilkan pratinjau tabel baru.",
  "xray.assign": "Variabel lokal diperbarui dan terikat ke objek di heap.",
  "xray.stdout": "Keluaran dikirim ke stdout melalui print().",
  "xray.step_limit": "Batas maksimum langkah trace tercapai untuk mencegah infinite loop.",

  // Structure Preview Badges (F4 Cycler & Slice Visualizer)
  "mutability.list_mutable": "list [...] — Mutable, terurut, boleh duplikat",
  "mutability.tuple_immutable": "tuple (...) — Immutable, terurut, aman sebagai record",
  "mutability.set_unique_mutable": "set {...} — Mutable, unik, lookup keanggotaan O(1)",
  "venn.inner": "INNER JOIN — Hanya kunci yang cocok di kedua DataFrame",
  "venn.left": "LEFT JOIN — Semua baris kiri + pasangan kanan yang cocok",
  "venn.right": "RIGHT JOIN — Semua baris kanan + pasangan kiri yang cocok",
  "venn.outer": "OUTER JOIN — Gabungan seluruh kunci kiri dan kanan",
  "null_check.is_none": "Pythonic: `is None` menguji identitas singleton None",
  "null_check.is_not_none": "Pythonic: `is not None` menguji nilai tidak kosong",
  "null_check.eq_none": "Non-Pythonic: hindari `== None`, ganti dengan `is None`",
  "null_check.neq_none": "Non-Pythonic: hindari `!= None`, ganti dengan `is not None`",
  "sort.asc": "Urut menaik (terkecil → terbesar / A → Z)",
  "sort.desc": "Urut menurun (terbesar → terkecil / Z → A)",
  "slice.forward": "Slicing maju [start:stop]",
  "slice.step": "Slicing melangkah [start:stop:step]",
  "slice.reverse": "Slicing terbalik dengan langkah negatif [::-1]",
};
