const WIB_TIMEZONE = "Asia/Jakarta";

function formatDateInWIB(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function todayWIB(): string {
  return formatDateInWIB(new Date());
}

export function daysAgoWIB(days: number): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return formatDateInWIB(d);
}

/**
 * Normalize user-provided date string into yyyy-mm-dd (Asia/Jakarta).
 * Supports "today"/"hari ini", "yesterday"/"kemarin", "yyyy-mm-dd", "dd/mm/yyyy", "dd-mm-yyyy".
 */
export function parseDateInput(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === "today" || trimmed === "hari ini" || trimmed === "skrg") {
    return todayWIB();
  }
  if (trimmed === "yesterday" || trimmed === "kemarin" || trimmed === "kmrn") {
    return daysAgoWIB(1);
  }

  // yyyy-mm-dd
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return validateYMD(Number(y), Number(m), Number(d));
  }

  // dd/mm/yyyy or dd-mm-yyyy
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    return validateYMD(Number(y), Number(m), Number(d));
  }

  return null;
}

function validateYMD(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}
