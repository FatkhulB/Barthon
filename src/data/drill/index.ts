import type { DrillCard, TierId } from "@/data/types";

export const DRILL_COPY: Record<string, string> = {};

type RawDrill = {
  id: string;
  tier: TierId;
  kind: DrillCard["kind"];
  conceptKey: string;
  prompt: string;
  snippet?: string;
  answer: string;
  explanation: string;
};

function makeCards(raws: RawDrill[]): DrillCard[] {
  return raws.map((r) => {
    DRILL_COPY[`drill.${r.id}.p`] = r.prompt;
    DRILL_COPY[`drill.${r.id}.a`] = r.answer;
    DRILL_COPY[`drill.${r.id}.e`] = r.explanation;
    return {
      id: r.id,
      tier: r.tier,
      kind: r.kind,
      conceptKey: r.conceptKey,
      promptId: `drill.${r.id}.p`,
      codeSnippet: r.snippet,
      answerRevealId: `drill.${r.id}.a`,
      explanationId: `drill.${r.id}.e`,
    };
  });
}

const RAW_CARDS: RawDrill[] = [
  // Tier 0 (10)
  { id: "d01", tier: 0, kind: "predict_output", conceptKey: "py.primitive_types", prompt: "Apa tipe hasil dari `10 / 2` di Python 3?", snippet: "type(10 / 2)", answer: "<class 'float'>", explanation: "Operator `/` selalu mengembalikan float (`5.0`)." },
  { id: "d02", tier: 0, kind: "quick_code", conceptKey: "py.floor_division", prompt: "Operator untuk pembagian bulat ke bawah?", answer: "//", explanation: "`//` membulatkan hasil bagi ke bawah (floor division)." },
  { id: "d03", tier: 0, kind: "predict_output", conceptKey: "py.modulo", prompt: "Apa hasil `divmod(25, 12)`?", snippet: "divmod(25, 12)", answer: "(2, 1)", explanation: "25 dibagi 12 adalah 2 sisa 1." },
  { id: "d04", tier: 0, kind: "quick_code", conceptKey: "py.fstring", prompt: "Format angka `150000` menjadi `Rp 150,000` memakai f-string.", answer: 'f"Rp {150000:,.0f}"', explanation: "Specifier `,.0f` memberi pemisah ribuan tanpa desimal." },
  { id: "d05", tier: 0, kind: "spot_bug", conceptKey: "py.boolean_logic", prompt: "Apa prioritas operator boolean dari tertinggi ke terendah?", answer: "not → and → or", explanation: "Selalu beri tanda kurung jika `or` harus dievaluasi lebih dulu dari `and`." },
  { id: "d06", tier: 0, kind: "predict_output", conceptKey: "py.variables", prompt: "Apa hasil `2 + 3 * 4`?", snippet: "2 + 3 * 4", answer: "14", explanation: "Perkalian dikerjakan lebih dulu daripada penjumlahan." },
  { id: "d07", tier: 0, kind: "quick_code", conceptKey: "py.for_loop", prompt: "Kata kunci untuk mengulang setiap item dalam list?", answer: "for item in items:", explanation: "Loop `for` mengunjungi setiap elemen iterable secara berurutan." },
  { id: "d08", tier: 0, kind: "quick_code", conceptKey: "py.builtin_aggregates", prompt: "Fungsi bawaan untuk menghitung jumlah elemen list?", answer: "len(items)", explanation: "`len()` berjalan O(1) pada list/dict/set." },
  { id: "d09", tier: 0, kind: "shortcut", conceptKey: "py.basic_arithmetic", prompt: "Shortcut menjalankan kode Python di Barthon Studio?", answer: "Ctrl+Enter / ⌘+Enter", explanation: "Eksekusi langsung tanpa berpindah ke mouse." },
  { id: "d10", tier: 0, kind: "spot_bug", conceptKey: "py.accumulator", prompt: "Kesalahan umum jika `total = 0` ditulis di dalam blok `for`?", answer: "total ter-reset ke 0 di setiap iterasi", explanation: "Inisialisasi akumulator harus berada di luar loop." },
  // Tier 1 (10)
  { id: "d11", tier: 1, kind: "predict_output", conceptKey: "py.float_trap", prompt: "Apa hasil `0.1 + 0.2 == 0.3`?", snippet: "0.1 + 0.2 == 0.3", answer: "False", explanation: "Float biner IEEE-754 menghasilkan `0.30000000000000004`." },
  { id: "d12", tier: 1, kind: "quick_code", conceptKey: "py.decimal_exact", prompt: "Cara paling aman membuat Decimal 0.11?", answer: 'Decimal("0.11")', explanation: "Kirim string agar tidak mewarisi galat float biner." },
  { id: "d13", tier: 1, kind: "spot_bug", conceptKey: "py.none_identity", prompt: "Perbaiki `if x == None:` sesuai PEP-8.", answer: "if x is None:", explanation: "Identitas singleton `None` selalu diperiksa dengan `is`." },
  { id: "d14", tier: 1, kind: "predict_output", conceptKey: "py.truthiness", prompt: "Apa hasil `bool(0)` dan `bool([])`?", answer: "False dan False", explanation: "Angka 0 dan list kosong bersifat falsy; hati-hati bila 0 adalah data valid." },
  { id: "d15", tier: 1, kind: "quick_code", conceptKey: "py.list_slicing", prompt: "Ambil 3 elemen terakhir dari `xs`?", answer: "xs[-3:]", explanation: "Indeks negatif menghitung mundur dari akhir list." },
  { id: "d16", tier: 1, kind: "quick_code", conceptKey: "py.sorted_non_mutating", prompt: "Urutkan `xs` tanpa mengubah list aslinya.", answer: "sorted(xs)", explanation: "`sorted()` mengembalikan list baru; `xs.sort()` memutasi in-place." },
  { id: "d17", tier: 1, kind: "quick_code", conceptKey: "py.dict_get", prompt: "Ambil key `k` dari dict `d` dengan default 0?", answer: "d.get(k, 0)", explanation: "Menghindari `KeyError` saat kunci belum ada." },
  { id: "d18", tier: 1, kind: "quick_code", conceptKey: "py.set_ops", prompt: "Operator irisan (intersection) antara dua set `a` dan `b`?", answer: "a & b", explanation: "Kompleksitas O(min(len(a), len(b)))." },
  { id: "d19", tier: 1, kind: "spot_bug", conceptKey: "py.mutable_default", prompt: "Mengapa `def f(x=[]):` berbahaya?", answer: "List default dibagi lintas semua pemanggilan", explanation: "Gunakan `x=None` lalu buat `[]` di dalam fungsi." },
  { id: "d20", tier: 1, kind: "shortcut", conceptKey: "py.pep484_hints", prompt: "Shortcut memformat kode PEP-8 di editor?", answer: "Ctrl+Shift+F / ⌘+Shift+F", explanation: "Menyelaraskan spasi operator & indentasi 4 spasi." },
  // Tier 2 (10)
  { id: "d21", tier: 2, kind: "quick_code", conceptKey: "py.enumerate_zip", prompt: "Iterasi `xs` dengan indeks mulai dari 1?", answer: "enumerate(xs, start=1)", explanation: "Lebih bersih dibanding `range(len(xs))`." },
  { id: "d22", tier: 2, kind: "quick_code", conceptKey: "py.enumerate_zip", prompt: "Gabungkan dua list sejajar `a` dan `b` saat loop?", answer: "zip(a, b)", explanation: "Mengembalikan tuple `(x, y)` per posisi." },
  { id: "d23", tier: 2, kind: "spot_bug", conceptKey: "py.str_cleaning", prompt: "Apa beda `.removeprefix('GDG-')` vs `.lstrip('GDG-')`?", answer: "removeprefix menghapus prefix utuh; lstrip menghapus karakter satu-satu", explanation: "`lstrip` bisa memotong huruf `G` atau `D` dari nama kota." },
  { id: "d24", tier: 2, kind: "quick_code", conceptKey: "py.str_cleaning", prompt: "Hapus spasi ganda dan gabung kata dengan `-`?", answer: '"-".join(s.lower().split())', explanation: "`.split()` otomatis mengabaikan spasi berulang." },
  { id: "d25", tier: 2, kind: "quick_code", conceptKey: "py.regex_search", prompt: "Awalan string untuk pola regex agar `\\d` tidak di-escape ganda?", answer: 'r"\\d+"', explanation: "Raw string menjaga backslash tetap utuh untuk engine regex." },
  { id: "d26", tier: 2, kind: "spot_bug", conceptKey: "py.datetime_strptime", prompt: "Apa kode `strptime` untuk BULAN (bukan menit)?", answer: "%m", explanation: "`%M` huruf besar berarti menit (00–59)." },
  { id: "d27", tier: 2, kind: "spot_bug", conceptKey: "py.anti_bare_except", prompt: "Perbaiki `except:` agar aman.", answer: "except (ValueError, TypeError):", explanation: "Bare `except:` menelan bug logika dan interrupt sistem." },
  { id: "d28", tier: 2, kind: "quick_code", conceptKey: "py.csv_dictreader", prompt: "Pembungkus string agar bisa dibaca `csv.DictReader`?", answer: "io.StringIO(raw_csv)", explanation: "Bekerja 100% di memori tanpa menulis disk." },
  { id: "d29", tier: 2, kind: "quick_code", conceptKey: "py.json_serde", prompt: "Ubah dict ke string JSON terurut kuncinya?", answer: "json.dumps(d, sort_keys=True)", explanation: "Memastikan hasil serialisasi deterministik." },
  { id: "d30", tier: 2, kind: "spot_bug", conceptKey: "py.reconciliation_fanout", prompt: "Cara mencegah fan-out saat lookup mutasi bank ganda?", answer: "Pre-agregasi nominal per kode referensi", explanation: "Jangan menimpa dict langsung dengan `{ref: nominal}`." },
  // Tier 3 (10)
  { id: "d31", tier: 3, kind: "quick_code", conceptKey: "pd.boolean_mask", prompt: "Operator logika AND untuk menggabung dua mask pandas?", answer: "&", explanation: "Bungkus tiap kondisi dengan tanda kurung `(...) & (...)`." },
  { id: "d32", tier: 3, kind: "spot_bug", conceptKey: "pd.copy_safe", prompt: "Cara mencegah `SettingWithCopyWarning` setelah `.loc`?", answer: "Tambahkan .copy()", explanation: "Memastikan hasil slice adalah DataFrame independen." },
  { id: "d33", tier: 3, kind: "quick_code", conceptKey: "pd.fillna_isna", prompt: "Ubah kolom string angka kotor jadi numeric tanpa crash?", answer: 'pd.to_numeric(s, errors="coerce")', explanation: "Nilai gagal parse berubah menjadi `NaN`." },
  { id: "d34", tier: 3, kind: "quick_code", conceptKey: "pd.str_accessor", prompt: "Trim spasi seluruh elemen Series string?", answer: "s.str.strip()", explanation: "Berjalan vektor di seluruh kolom." },
  { id: "d35", tier: 3, kind: "quick_code", conceptKey: "pd.dt_accessor", prompt: "Ambil tahun-bulan dari Series datetime?", answer: 's.dt.strftime("%Y-%m")', explanation: "Atau `.dt.to_period('M')` untuk Period." },
  { id: "d36", tier: 3, kind: "spot_bug", conceptKey: "pd.dropna_false", prompt: "Agar grup `NaN` tidak hilang saat `groupby`?", answer: "dropna=False", explanation: "Secara default pandas membuang grup null." },
  { id: "d37", tier: 3, kind: "quick_code", conceptKey: "pd.named_aggregation", prompt: "Hitung jumlah unik dalam `.agg()`?", answer: 'unik=("col", "nunique")', explanation: "Named aggregation menghasilkan kolom datar rapi." },
  { id: "d38", tier: 3, kind: "quick_code", conceptKey: "pd.merge_validate", prompt: "Parameter `pd.merge` untuk menjaga kardinalitas relasi?", answer: 'validate="many_to_one"', explanation: "Melempar `MergeError` jika duplikat merusak relasi." },
  { id: "d39", tier: 3, kind: "quick_code", conceptKey: "pd.window_cumsum", prompt: "Buat jumlah kumulatif (running total) di pandas?", answer: "s.cumsum()", explanation: "Urutkan baris terlebih dahulu sebelum `.cumsum()`." },
  { id: "d40", tier: 3, kind: "quick_code", conceptKey: "pd.rank_dense", prompt: "Ranking tanpa celah saat nilai seri?", answer: 's.rank(method="dense")', explanation: "Dua juara 1 akan diikuti peringkat 2, bukan 3." },
  // Tier 4 (10)
  { id: "d41", tier: 4, kind: "quick_code", conceptKey: "py.generator_yield", prompt: "Kata kunci membuat fungsi generator lazy?", answer: "yield", explanation: "Menghemat memori O(1) dibanding return list penuh." },
  { id: "d42", tier: 4, kind: "quick_code", conceptKey: "py.itertools", prompt: "Ambil 5 elemen pertama dari generator?", answer: "itertools.islice(gen, 5)", explanation: "Generator tidak bisa di-slice dengan `[:5]`." },
  { id: "d43", tier: 4, kind: "quick_code", conceptKey: "py.itertools", prompt: "Running total lazy menggunakan `itertools`?", answer: "itertools.accumulate(xs)", explanation: "Setara cumsum tanpa memuat seluruh list." },
  { id: "d44", tier: 4, kind: "quick_code", conceptKey: "py.functools_partial", prompt: "Kunci satu argumen fungsi secara fungsional?", answer: "functools.partial(fn, k=v)", explanation: "Menghasilkan callable baru siap pakai." },
  { id: "d45", tier: 4, kind: "quick_code", conceptKey: "py.lru_cache", prompt: "Decorator untuk memoization rekursi di stdlib?", answer: "@lru_cache(maxsize=None)", explanation: "Menyimpan hasil panggilan sebelumnya berdasarkan argumen." },
  { id: "d46", tier: 4, kind: "spot_bug", conceptKey: "py.dataclass", prompt: "Cara aman memberi default list pada field `@dataclass`?", answer: "field(default_factory=list)", explanation: "Mencegah shared mutable list antar instance." },
  { id: "d47", tier: 4, kind: "quick_code", conceptKey: "py.frozen_immutable", prompt: "Flag agar instance `@dataclass` bersifat immutable?", answer: "frozen=True", explanation: "Mencegah modifikasi atribut & memungkinkan hashing." },
  { id: "d48", tier: 4, kind: "quick_code", conceptKey: "pd.json_normalize", prompt: "Fungsi pandas untuk meratakan list of nested dict JSON?", answer: "pd.json_normalize(data)", explanation: "Otomatis membentuk kolom bertitik seperti `payload.total`." },
  { id: "d49", tier: 4, kind: "quick_code", conceptKey: "pd.melt_tidy", prompt: "Ubah tabel lebar ke format panjang (tidy data)?", answer: "pd.melt(df, id_vars=..., value_vars=...)", explanation: "Kebalikan dari `pivot_table`." },
  { id: "d50", tier: 4, kind: "spot_bug", conceptKey: "py.cycle_guard", prompt: "Cara mencegah `RecursionError` pada graf siklik?", answer: "Simpan node yang sudah dikunjungi di `visited: set`", explanation: "Berhenti bila node saat ini sudah ada di `visited`." },
  // Tier 5 (10)
  { id: "d51", tier: 5, kind: "quick_code", conceptKey: "py.protocol_typing", prompt: "Kelas dasar `typing` untuk structural subtyping?", answer: "Protocol", explanation: "Kontrak tanpa memaksa pewarisan keras." },
  { id: "d52", tier: 5, kind: "quick_code", conceptKey: "py.composition_di", prompt: "Pola utama menyuntikkan strategi ke class?", answer: "Lewat parameter __init__ (composition)", explanation: "Lebih fleksibel & mudah diuji dibanding subclassing." },
  { id: "d53", tier: 5, kind: "quick_code", conceptKey: "py.finance_pmt", prompt: "Pembulatan akuntansi standar untuk Rupiah?", answer: "ROUND_HALF_UP", explanation: "Menghindari banker's rounding pada `.5`." },
  { id: "d54", tier: 5, kind: "quick_code", conceptKey: "np.broadcasting_2d", prompt: "Ubah array 1D `(3,)` jadi kolom `(3, 1)` di NumPy?", answer: "arr[:, None]", explanation: "Memungkinkan perkalian silang grid 2D tanpa loop." },
  { id: "d55", tier: 5, kind: "spot_bug", conceptKey: "py.deepcopy", prompt: "Bedanya `list.copy()` dan `copy.deepcopy()`?", answer: "deepcopy menyalin objek bersarang hingga tuntas", explanation: "Shallow copy tetap berbagi dict/list di dalamnya." },
  { id: "d56", tier: 5, kind: "spot_bug", conceptKey: "py.late_binding", prompt: "Perbaiki `[lambda x: x * k for k in (1, 2, 3)]`?", answer: "[lambda x, k=k: x * k for k in (1, 2, 3)]", explanation: "Ikat nilai `k` pada saat definisi lambda." },
  { id: "d57", tier: 5, kind: "quick_code", conceptKey: "py.bigo_optimization", prompt: "Struktur data O(1) pengganti pencarian `x in list`?", answer: "set atau dict", explanation: "Mengubah kompleksitas `O(n²)` menjadi `O(n)`." },
  { id: "d58", tier: 5, kind: "quick_code", conceptKey: "pd.vectorization", prompt: "Pengganti vektor untuk if-else per baris di pandas?", answer: "np.where(cond, a, b)", explanation: "Jauh lebih cepat daripada `.iterrows()`." },
  { id: "d59", tier: 5, kind: "spot_bug", conceptKey: "py.defensive_contracts", prompt: "Mengapa `isinstance(True, int)` bernilai `True`?", answer: "`bool` adalah subclass dari `int`", explanation: "Selalu tambahkan `and not isinstance(x, bool)`." },
  { id: "d60", tier: 5, kind: "shortcut", conceptKey: "py.path_sanitization", prompt: "Shortcut membuka Execution X-Ray di editor?", answer: "Ctrl+Shift+X / ⌘+Shift+X", explanation: "Inspeksi alur variabel dan frame heap secara langsung." },
];

export const DRILL_CARDS: DrillCard[] = makeCards(RAW_CARDS);
