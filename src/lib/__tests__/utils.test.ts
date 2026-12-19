import { describe, expect, it } from "vitest";
import { cn, formatNumberId, formatRupiahId } from "../utils";

describe("utils", () => {
  describe("cn", () => {
    it("merges conflicting Tailwind classes deterministically", () => {
      expect(cn("px-2 py-1 text-sm", "px-4 text-base")).toBe("py-1 px-4 text-base");
      expect(cn("bg-red-500", false && "bg-blue-500", "bg-sky-600")).toBe("bg-sky-600");
    });
  });

  describe("formatNumberId", () => {
    it("formats numbers using Indonesian locale conventions", () => {
      expect(formatNumberId(1234567.5)).toBe("1.234.567,5");
      expect(formatNumberId(0)).toBe("0");
    });
  });

  describe("formatRupiahId", () => {
    it("formats Indonesian Rupiah without decimals", () => {
      expect(formatRupiahId(150000)).toBe("Rp 150.000");
      expect(formatRupiahId(0)).toBe("Rp 0");
      expect(formatRupiahId(-25000)).toBe("-Rp 25.000");
    });
  });
});
