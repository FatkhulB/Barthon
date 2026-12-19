import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS class names deterministically with conflict resolution.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format numbers using Indonesian locale conventions (`.` thousands, `,` decimals).
 */
export function formatNumberId(
  value: number,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat("id-ID", options).format(value);
}

/**
 * Format Indonesian Rupiah amounts cleanly without decimal places (e.g. `Rp 150.000`).
 */
export function formatRupiahId(value: number): string {
  const rounded = Math.round(value);
  const absFormatted = formatNumberId(Math.abs(rounded), {
    maximumFractionDigits: 0,
  });
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}
