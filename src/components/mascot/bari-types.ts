export type BariMood =
  | "idle"
  | "waving"
  | "thinking"
  | "cheering"
  | "celebrating"
  | "encouraging"
  | "streak_fire";

export const BARI_MOODS: BariMood[] = [
  "idle",
  "waving",
  "thinking",
  "cheering",
  "celebrating",
  "encouraging",
  "streak_fire",
];

export const DEFAULT_TIPS_ID = [
  "Gunakan list comprehension [x * 2 for x in angka if x > 0] untuk transformasi ringkas dan Pythonic.",
  "Tekan Ctrl+Enter di Python Studio untuk mengeksekusi skrip CPython di sandbox secara instan.",
  "Pakai Execution X-Ray untuk melacak perubahan variabel lokal dan aliasing memori langkah demi langkah.",
  "Bandingkan None selalu dengan `is None` atau `is not None`, bukan operator `==`.",
  "Ingin gaya kode dengan type hints PEP-484? Aktifkan Style Mode Typed di Pengaturan Barthon!",
];

export function getBariMouthPath(mood: BariMood): string {
  if (mood === "celebrating" || mood === "cheering" || mood === "streak_fire") {
    return "M 32 45 Q 40 54 48 45";
  }
  if (mood === "thinking") {
    return "M 35 47 Q 40 45 45 47";
  }
  if (mood === "encouraging") {
    return "M 34 46 Q 40 49 46 46";
  }
  return "M 34 45 Q 40 50 46 45";
}
