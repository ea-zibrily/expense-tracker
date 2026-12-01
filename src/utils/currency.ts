/**
 * Format numeric IDR value as "Rp35.000", "-Rp50.000", or "Rp0".
 */
export function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (rounded < 0) {
    return `-Rp${absFormatted}`;
  }
  return `Rp${absFormatted}`;
}

export function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

/**
 * Parse IDR amount strings including Indonesian & English shorthand:
 * - "35000", "35.000", "35,000", "Rp 35.000"
 * - "35rb", "35ribu", "35k", "35.5k", "35,5rb"
 * - "1.5jt", "1,5jt", "1.5juta", "2m"
 * Returns positive integer amount or null if invalid.
 */
export function parseAmount(raw: string): number | null {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^rp\.?\s*/i, "").replace(/\s+/g, "");
  if (!cleaned) return null;

  let multiplier = 1;
  if (/(juta|jt|m)$/.test(cleaned)) {
    multiplier = 1_000_000;
    cleaned = cleaned.replace(/(juta|jt|m)$/, "");
  } else if (/(ribu|rb|k)$/.test(cleaned)) {
    multiplier = 1_000;
    cleaned = cleaned.replace(/(ribu|rb|k)$/, "");
  }

  if (!cleaned) return null;

  let numeric: number;
  if (multiplier > 1) {
    // Allow decimal comma or dot for shorthand like "1,5jt" or "35.5k"
    const normalized = cleaned.replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
    numeric = Number(normalized) * multiplier;
  } else {
    // Strip thousand separators (dots or commas) for full Rupiah amounts like "250.000"
    const normalized = cleaned.replace(/[.,]/g, "");
    if (!/^\d+$/.test(normalized)) return null;
    numeric = Number(normalized);
  }

  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric);
}
