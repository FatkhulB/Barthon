import type { DojoArena, DojoPrompt } from "@/data/types";

export const DOJO_COPY: Record<string, string> = {};

function makeArena(
  slug: string,
  title: string,
  subtitle: string,
  difficulty: DojoArena["difficulty"],
  timeLimitSec: number,
  prompts: Array<
    Omit<DojoPrompt, "id" | "instructionId" | "contextHintId"> & {
      instruction: string;
      hint: string;
    }
  >,
): DojoArena {
  DOJO_COPY[`dojo.${slug}.title`] = title;
  DOJO_COPY[`dojo.${slug}.sub`] = subtitle;
  return {
    slug,
    titleId: `dojo.${slug}.title`,
    subtitleId: `dojo.${slug}.sub`,
    difficulty,
    timeLimitSec,
    prompts: prompts.map((p, i) => {
      const id = `${slug}-${i + 1}`;
      DOJO_COPY[`dojo.${id}.inst`] = p.instruction;
      DOJO_COPY[`dojo.${id}.hint`] = p.hint;
      return {
        id,
        kind: p.kind,
        category: p.category,
        targetTimeMs: p.targetTimeMs,
        instructionId: `dojo.${id}.inst`,
        contextHintId: `dojo.${id}.hint`,
        expectedCode: p.expectedCode,
        winCombo: p.winCombo,
        macCombo: p.macCombo,
        displayWin: p.displayWin,
        displayMac: p.displayMac,
      };
    }),
  };
}

export const DOJO_ARENAS: DojoArena[] = [
  makeArena("shortcut-studio", "Navigasi & Shortcut Studio", "Kuasai pintasan Windows & macOS tanpa menyentuh mouse.", "Pemula", 60, [
    { kind: "shortcut", category: "navigation", targetTimeMs: 4000, instruction: "Jalankan kode Python di editor", hint: "Eksekusi langsung sel aktif", winCombo: ["Control", "Enter"], macCombo: ["Meta", "Enter"], displayWin: "Ctrl+Enter", displayMac: "⌘+Enter" },
    { kind: "shortcut", category: "formatting", targetTimeMs: 4500, instruction: "Format kode Python (PEP-8)", hint: "Rapikan spasi operator & indentasi", winCombo: ["Control", "Shift", "F"], macCombo: ["Meta", "Shift", "F"], displayWin: "Ctrl+Shift+F", displayMac: "⌘+Shift+F" },
    { kind: "shortcut", category: "navigation", targetTimeMs: 4500, instruction: "Buka Execution X-Ray", hint: "Lacak langkah sys.settrace", winCombo: ["Control", "Shift", "X"], macCombo: ["Meta", "Shift", "X"], displayWin: "Ctrl+Shift+X", displayMac: "⌘+Shift+X" },
    { kind: "shortcut", category: "navigation", targetTimeMs: 4000, instruction: "Buka Command Palette", hint: "Lompat cepat ke misi atau Playbook", winCombo: ["Control", "K"], macCombo: ["Meta", "K"], displayWin: "Ctrl+K", displayMac: "⌘+K" },
  ]),
  makeArena("basics-sprint", "Sprint Dasar & f-string", "Ketik ekspresi Python dasar dengan cepat dan presisi.", "Pemula", 60, [
    { kind: "snippet", category: "basics", targetTimeMs: 6000, instruction: "Format Rupiah tanpa desimal", hint: "Gunakan f-string format :,.0f", expectedCode: 'f"Rp {harga:,.0f}"' },
    { kind: "snippet", category: "basics", targetTimeMs: 5500, instruction: "Pembagian bulat & sisa bagi", hint: "Gunakan divmod bawaan", expectedCode: "divmod(stok, 12)" },
    { kind: "snippet", category: "basics", targetTimeMs: 5000, instruction: "Cek identitas None yang benar", hint: "Hindari == None", expectedCode: "val is None" },
  ]),
  makeArena("collections-reflex", "Refleks List, Dict & Set", "Latihan otot untuk lookup, slicing, dan himpunan.", "Menengah", 75, [
    { kind: "snippet", category: "collections", targetTimeMs: 6000, instruction: "Akumulator dict aman", hint: "Pakai .get() dengan default 0", expectedCode: "acc[k] = acc.get(k, 0) + 1" },
    { kind: "snippet", category: "collections", targetTimeMs: 5500, instruction: "Balik urutan list tanpa mutasi", hint: "Gunakan slicing step negatif", expectedCode: "items[::-1]" },
    { kind: "snippet", category: "collections", targetTimeMs: 5500, instruction: "Irisan unik dua set terurut", hint: "Gabung sorted() dan operator &", expectedCode: "sorted(a & b)" },
  ]),
  makeArena("comprehensions-flow", "Aliran Comprehension", "Tulis comprehension idiomatik dalam satu tarikan napas.", "Menengah", 75, [
    { kind: "snippet", category: "comprehensions", targetTimeMs: 7000, instruction: "List comprehension dengan filter", hint: "Saring angka genap saja", expectedCode: "[x for x in xs if x % 2 == 0]" },
    { kind: "snippet", category: "comprehensions", targetTimeMs: 7500, instruction: "Dict comprehension dari pasangan zip", hint: "Pasangkan k dan v", expectedCode: "{k: v for k, v in zip(ks, vs)}" },
    { kind: "snippet", category: "comprehensions", targetTimeMs: 6500, instruction: "Penomoran list mulai dari 1", hint: "Pakai enumerate(..., start=1)", expectedCode: "list(enumerate(xs, start=1))" },
  ]),
  makeArena("pandas-sprint", "Sprint Vektor pandas", "Ubah kebiasaan loop menjadi idiom pandas yang tajam.", "Pro", 90, [
    { kind: "snippet", category: "pandas", targetTimeMs: 7500, instruction: "Bersihkan kolom teks vektor", hint: "Rangkai .str.strip().str.upper()", expectedCode: 'df["s"].str.strip().str.upper()' },
    { kind: "snippet", category: "pandas", targetTimeMs: 7500, instruction: "Isi nilai kosong dengan 0", hint: "Gunakan fillna(0)", expectedCode: 'df["x"].fillna(0)' },
    { kind: "snippet", category: "pandas", targetTimeMs: 8000, instruction: "Filter nilai non-null dengan isna", hint: "Gunakan negasi ~", expectedCode: 'df.loc[~df["x"].isna()]' },
  ]),
  makeArena("functions-pro", "Refleks Fungsi & Refactor", "Pola fungsi murni, Decimal, dan keamanan modern.", "Pro", 90, [
    { kind: "snippet", category: "functions", targetTimeMs: 7000, instruction: "Deduplikasi berurutan O(n)", hint: "Manfaatkan dict.fromkeys", expectedCode: "list(dict.fromkeys(xs))" },
    { kind: "snippet", category: "functions", targetTimeMs: 7500, instruction: "Inisialisasi Decimal eksak", hint: "Selalu kirim string", expectedCode: 'Decimal("0.11")' },
    { kind: "snippet", category: "functions", targetTimeMs: 7000, instruction: "Cycler F4 di kursor koleksi/None", hint: "Tekan tombol F4 di editor", expectedCode: "is not None" },
  ]),
];
