import type { SheetConfig } from "../types.js";
import {
  clearCachedConfig,
  getCachedConfig,
  setCachedConfig,
} from "../store/blobs.js";
import { sheetsBatchGet, type ValueRange } from "./client.js";

const CONFIG_RANGES = [
  "Config!A3:A8", // Accounts
  "Config!E3:E14", // Expense Categories (12 dynamic slots)
  "Config!H3:H6", // Income Categories
  "Config!A13:A16", // Portfolio Assets
  "Config!H10:H13", // Portfolio Tx Types
  "Config!L3:L12", // Portfolio Targets (Assets + active Debt names)
];

function extractColumnStrings(vr: ValueRange | undefined): string[] {
  if (!vr?.values) return [];
  return vr.values
    .map((row) => String(row[0] ?? "").trim())
    .filter((v) => v.length > 0);
}

export async function fetchSheetConfig(forceRefresh = false): Promise<SheetConfig> {
  if (!forceRefresh) {
    try {
      const cached = await getCachedConfig();
      if (cached) return cached;
    } catch {
      // Ignore Blobs cache read errors and fall through to live Sheets fetch
    }
  } else {
    try {
      await clearCachedConfig();
    } catch {
      // Ignore
    }
  }

  const ranges = await sheetsBatchGet(CONFIG_RANGES, "FORMATTED_VALUE");
  const config: SheetConfig = {
    accounts: extractColumnStrings(ranges[0]),
    expenseCategories: extractColumnStrings(ranges[1]),
    incomeCategories: extractColumnStrings(ranges[2]),
    portfolioAssets: extractColumnStrings(ranges[3]),
    portfolioTxTypes: extractColumnStrings(ranges[4]),
    portfolioTargets: extractColumnStrings(ranges[5]),
    fetchedAt: Date.now(),
  };

  try {
    await setCachedConfig(config);
  } catch {
    // Cache write failure should not block the user request
  }

  return config;
}

/**
 * Case-insensitive fuzzy match against a valid Config list.
 * Returns the exact canonical label from Config, or null if no match.
 */
export function matchConfigValue(
  input: string,
  validList: string[]
): string | null {
  const needle = input.trim().toLowerCase();
  if (!needle) return null;

  // 1. Exact case-insensitive match
  const exact = validList.find((item) => item.toLowerCase() === needle);
  if (exact) return exact;

  // 2. Prefix match (e.g. "trans" -> "Transportation", "ent" -> "Entertainment")
  const prefix = validList.find((item) =>
    item.toLowerCase().startsWith(needle)
  );
  if (prefix) return prefix;

  // 3. Substring match (e.g. "uang" -> "Pasar Uang", "hustle" -> "Side hustle")
  const contains = validList.find((item) =>
    item.toLowerCase().includes(needle)
  );
  return contains ?? null;
}
