import { GoogleGenAI } from "@google/genai";
import type { SheetConfig } from "../types.js";
import { matchConfigValue } from "../sheets/config.js";
import { getEnv, requireEnv } from "../utils/env.js";
import { daysAgoWIB, parseDateInput, todayWIB } from "../utils/date.js";
import {
  buildParseResponseSchema,
  type ParseResult,
  type RawAIParseOutput,
} from "./schema.js";

const PRIMARY_MODEL_ID = "gemini-3.8-flash";
const FALLBACK_MODEL_ID = "gemini-3.5-flash-lite";
const AI_CALL_TIMEOUT_MS = 8_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function buildSystemInstruction(config: SheetConfig): string {
  const today = todayWIB();
  const yesterday = daysAgoWIB(1);
  const defaultAccount = getEnv("DEFAULT_ACCOUNT")?.trim() || config.accounts[0] || "BCA";

  return [
    "You are a fast, accurate personal finance transaction parser for an Indonesian user (IDR / Asia/Jakarta).",
    "Extract a single structured transaction from the user's Indonesian, English, or mixed casual message.",
    "",
    `Today (WIB): ${today}`,
    `Yesterday (WIB): ${yesterday}`,
    `Default Account (use ONLY if user omits account on expense/income/portfolio): ${defaultAccount}`,
    "",
    "VALID VALUES (MUST use exact spelling from these lists):",
    `- Accounts: ${config.accounts.join(", ")}`,
    `- Expense Categories: ${config.expenseCategories.join(", ")}`,
    `- Income Categories: ${config.incomeCategories.join(", ")}`,
    `- Portfolio Tx Types: ${config.portfolioTxTypes.join(", ")}`,
    `- Portfolio Assets & Active Debts (Targets): ${config.portfolioTargets.join(", ")}`,
    "",
    "RULES:",
    "1. Convert IDR shorthand accurately: 35rb/35k = 35000, 1.5jt/1,5jt = 1500000, 250.000 = 250000.",
    "2. Default date to Today unless user mentions 'kemarin'/'yesterday' or an explicit date.",
    "3. Moving money between two liquid accounts (e.g. 'tf 500rb bca ke gopay', 'topup gopay 200k dari mandiri') -> kind='transfer'.",
    "4. Buying/selling investments (Saham, Emas, Obligasi, Pasar Uang) or paying/adding debt -> kind='portfolio'.",
    "   - Buying/investing -> txType='Buy / Deposit'",
    "   - Selling/withdrawing investment -> txType='Sell / Withdraw'",
    "   - Paying debt/CC/cicilan -> txType='Debt Payment'",
    "   - Adding new debt -> txType='Add Debt'",
    "5. Salary, bonus, freelance, cashback, interest -> kind='income'.",
    "6. Daily spending -> kind='expense'. Pick the closest Expense Category (e.g. coffee/boba/cemilan -> 'Snack', meals/warteg/gofood -> 'Food', gojek/grab/bensin/tol -> 'Transportation', listrik/internet/pulsa -> 'Utility').",
    "7. If amount is missing or message is not a transaction, return kind='clarification' with a brief, helpful reply.",
  ].join("\n");
}

function validateAndNormalize(
  raw: RawAIParseOutput,
  config: SheetConfig
): ParseResult {
  if (raw.kind === "clarification") {
    return {
      ok: false,
      clarification:
        raw.clarification?.trim() ||
        "Could you include the amount and transaction details? Example: <code>kopi kenangan 35rb gopay</code>",
    };
  }

  const amount = Math.round(Number(raw.amount ?? 0));
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      clarification:
        "I couldn't detect a valid amount (Rp). Please include an amount, e.g. <code>kopi 35rb gopay</code>.",
    };
  }

  const date = (raw.date && parseDateInput(raw.date)) || todayWIB();
  const notes = (raw.notes ?? "").trim();
  const defaultAccount =
    matchConfigValue(getEnv("DEFAULT_ACCOUNT") ?? "", config.accounts) ||
    config.accounts[0] ||
    "BCA";

  if (raw.kind === "expense") {
    const category =
      matchConfigValue(raw.category ?? "", config.expenseCategories) ||
      matchConfigValue("Misc", config.expenseCategories) ||
      config.expenseCategories[0] ||
      "Misc";
    const account =
      matchConfigValue(raw.account ?? "", config.accounts) || defaultAccount;
    const allocation = (raw.allocation ?? "").trim() || category;

    return {
      ok: true,
      transaction: {
        kind: "expense",
        date,
        allocation,
        category,
        account,
        amount,
        notes,
      },
    };
  }

  if (raw.kind === "income") {
    const category =
      matchConfigValue(raw.category ?? "", config.incomeCategories) ||
      matchConfigValue("Misc", config.incomeCategories) ||
      config.incomeCategories[0] ||
      "Misc";
    const account =
      matchConfigValue(raw.account ?? "", config.accounts) || defaultAccount;
    const allocation = (raw.allocation ?? "").trim() || category;

    return {
      ok: true,
      transaction: {
        kind: "income",
        date,
        allocation,
        category,
        account,
        amount,
        notes,
      },
    };
  }

  if (raw.kind === "transfer") {
    const fromAccount = matchConfigValue(raw.fromAccount ?? "", config.accounts);
    const toAccount = matchConfigValue(raw.toAccount ?? "", config.accounts);
    if (!fromAccount || !toAccount) {
      return {
        ok: false,
        clarification: `Please specify both source and destination accounts (${config.accounts.join(", ")}). Example: <code>tf 500rb bca ke gopay</code>`,
      };
    }
    if (fromAccount === toAccount) {
      return {
        ok: false,
        clarification: `Source and destination accounts cannot both be <b>${fromAccount}</b>.`,
      };
    }
    return {
      ok: true,
      transaction: {
        kind: "transfer",
        date,
        fromAccount,
        toAccount,
        amount,
        notes,
      },
    };
  }

  if (raw.kind === "portfolio") {
    const txType =
      matchConfigValue(raw.txType ?? "", config.portfolioTxTypes) ||
      config.portfolioTxTypes[0] ||
      "Buy / Deposit";
    const target = matchConfigValue(raw.target ?? "", config.portfolioTargets);
    if (!target) {
      return {
        ok: false,
        clarification: `Which portfolio asset or debt is this for? Valid targets: ${config.portfolioTargets.join(", ")}.`,
      };
    }
    const account =
      matchConfigValue(raw.account ?? "", config.accounts) || defaultAccount;

    return {
      ok: true,
      transaction: {
        kind: "portfolio",
        date,
        txType,
        target,
        account,
        amount,
        notes,
      },
    };
  }

  return {
    ok: false,
    clarification:
      "I didn't recognize that transaction. Try something like <code>makan siang 45rb gopay</code> or type /help.",
  };
}

export async function parseNaturalLanguageMessage(
  text: string,
  config: SheetConfig
): Promise<ParseResult> {
  const apiKey = requireEnv("GEMINI_API_KEY").replace(/^["']|["']$/g, "");
  // Explicitly target Google's official Gemini API endpoint so Netlify AI Gateway's
  // auto-injected GOOGLE_GEMINI_BASE_URL never collides with a user-supplied GEMINI_API_KEY.
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { baseUrl: "https://generativelanguage.googleapis.com" },
  });

  const requestParams = {
    system_instruction: buildSystemInstruction(config),
    input: text,
    store: false,
    response_format: {
      type: "text" as const,
      mime_type: "application/json" as const,
      schema: buildParseResponseSchema(config),
    },
  };

  let interaction;
  try {
    interaction = await withTimeout(
      ai.interactions.create(
        {
          model: PRIMARY_MODEL_ID,
          ...requestParams,
        },
        { timeout_ms: AI_CALL_TIMEOUT_MS }
      ),
      AI_CALL_TIMEOUT_MS + 1_000,
      PRIMARY_MODEL_ID
    );
  } catch (err) {
    const status = (err as { statusCode?: number; status?: number })?.statusCode ??
      (err as { status?: number })?.status;
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient =
      status === 503 ||
      status === 429 ||
      /\b(503|429)\b|timed out|timeout|abort/i.test(msg);
    if (!isTransient) throw err;

    // Automatic fallback to high-throughput flash-lite on transient 503/429/timeout
    interaction = await withTimeout(
      ai.interactions.create(
        {
          model: FALLBACK_MODEL_ID,
          ...requestParams,
        },
        { timeout_ms: AI_CALL_TIMEOUT_MS }
      ),
      AI_CALL_TIMEOUT_MS + 1_000,
      FALLBACK_MODEL_ID
    );
  }

  const outputText = interaction.output_text?.trim();
  if (!outputText) {
    return {
      ok: false,
      clarification: "AI returned an empty response. Please try again or use a slash command (/help).",
    };
  }

  let parsed: RawAIParseOutput;
  try {
    parsed = JSON.parse(outputText) as RawAIParseOutput;
  } catch {
    return {
      ok: false,
      clarification: "Could not parse AI response. Please try phrasing it simply, e.g. <code>kopi 35rb gopay</code>.",
    };
  }

  return validateAndNormalize(parsed, config);
}
