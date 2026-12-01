import crypto from "node:crypto";
import type { EditableField, SheetConfig, Transaction } from "../types.js";
import { parseNaturalLanguageMessage } from "../ai/parser.js";
import { fetchSheetConfig, matchConfigValue } from "../sheets/config.js";
import {
  getBalanceSummary,
  getBudgetSummary,
  getExecutiveSummary,
  getNetWorthSummary,
} from "../sheets/summaries.js";
import {
  clearActiveEdit,
  getActiveEdit,
  getDraft,
  saveDraft,
} from "../store/blobs.js";
import { parseAmount } from "../utils/currency.js";
import { parseDateInput, todayWIB } from "../utils/date.js";
import {
  buildPreviewKeyboard,
  escapeHtml,
  formatBalanceSummary,
  formatBudgetSummary,
  formatExecutiveSummary,
  formatHelpMessage,
  formatNetWorthSummary,
  formatPreviewCard,
} from "./formatter.js";
import {
  editMessageText,
  sendChatAction,
  sendMessage,
  type TelegramMessage,
} from "./telegram.js";

function shortId(): string {
  return crypto.randomBytes(4).toString("hex"); // 8 hex chars
}

/**
 * Consumes a matching Config label (including multi-word labels like "Pasar Uang" or "Side hustle")
 * from the start of a token array.
 */
function consumeConfigToken(
  tokens: string[],
  validList: string[]
): { matched: string; rest: string[] } | null {
  // Try longest multi-word match first (up to 3 words)
  const maxWords = Math.min(3, tokens.length);
  for (let len = maxWords; len >= 1; len--) {
    const candidate = tokens.slice(0, len).join(" ");
    const exact = validList.find(
      (v) => v.toLowerCase() === candidate.toLowerCase()
    );
    if (exact) {
      return { matched: exact, rest: tokens.slice(len) };
    }
  }
  // Fallback to fuzzy single-word match (prefix/substring)
  const first = tokens[0];
  if (!first) return null;
  const fuzzy = matchConfigValue(first, validList);
  if (fuzzy) {
    return { matched: fuzzy, rest: tokens.slice(1) };
  }
  return null;
}

const INV_TYPE_ALIASES: Record<string, string> = {
  buy: "Buy / Deposit",
  deposit: "Buy / Deposit",
  beli: "Buy / Deposit",
  sell: "Sell / Withdraw",
  withdraw: "Sell / Withdraw",
  jual: "Sell / Withdraw",
  tarik: "Sell / Withdraw",
  paydebt: "Debt Payment",
  bayar: "Debt Payment",
  debtpay: "Debt Payment",
  adddebt: "Add Debt",
  utang: "Add Debt",
  hutang: "Add Debt",
};

export function parseQuickCommand(
  command: string,
  argText: string,
  config: SheetConfig
): { ok: true; transaction: Transaction } | { ok: false; error: string } {
  const [mainPart = "", notesPart = ""] = argText.split("|");
  const tokens = mainPart.trim().split(/\s+/).filter(Boolean);
  const explicitNotes = notesPart.trim();
  const date = todayWIB();

  if (command === "/exp" || command === "/inc") {
    const isIncome = command === "/inc";
    const categories = isIncome
      ? config.incomeCategories
      : config.expenseCategories;
    const usage = isIncome
      ? "<code>/inc &lt;amount&gt; &lt;category&gt; &lt;account&gt; &lt;allocation&gt; [| notes]</code>"
      : "<code>/exp &lt;amount&gt; &lt;category&gt; &lt;account&gt; &lt;allocation&gt; [| notes]</code>";

    if (tokens.length < 3) {
      return { ok: false, error: `Usage: ${usage}` };
    }

    const amount = parseAmount(tokens[0] ?? "");
    if (!amount) {
      return {
        ok: false,
        error: `Invalid amount: <code>${escapeHtml(tokens[0] ?? "")}</code>. Example: <code>35rb</code> or <code>1.5jt</code>.`,
      };
    }

    const catMatch = consumeConfigToken(tokens.slice(1), categories);
    if (!catMatch) {
      return {
        ok: false,
        error: `Unknown category. Valid options: ${categories.map(escapeHtml).join(", ")}`,
      };
    }

    const accMatch = consumeConfigToken(catMatch.rest, config.accounts);
    if (!accMatch) {
      return {
        ok: false,
        error: `Unknown account. Valid options: ${config.accounts.map(escapeHtml).join(", ")}`,
      };
    }

    const allocation = accMatch.rest.join(" ").trim() || catMatch.matched;
    return {
      ok: true,
      transaction: {
        kind: isIncome ? "income" : "expense",
        date,
        allocation,
        category: catMatch.matched,
        account: accMatch.matched,
        amount,
        notes: explicitNotes,
      },
    };
  }

  if (command === "/tf") {
    if (tokens.length < 3) {
      return {
        ok: false,
        error: "Usage: <code>/tf &lt;amount&gt; &lt;from_account&gt; &lt;to_account&gt; [notes]</code>",
      };
    }

    const amount = parseAmount(tokens[0] ?? "");
    if (!amount) {
      return {
        ok: false,
        error: `Invalid amount: <code>${escapeHtml(tokens[0] ?? "")}</code>.`,
      };
    }

    const fromMatch = consumeConfigToken(tokens.slice(1), config.accounts);
    if (!fromMatch) {
      return {
        ok: false,
        error: `Unknown source account. Valid: ${config.accounts.map(escapeHtml).join(", ")}`,
      };
    }

    const toMatch = consumeConfigToken(fromMatch.rest, config.accounts);
    if (!toMatch) {
      return {
        ok: false,
        error: `Unknown destination account. Valid: ${config.accounts.map(escapeHtml).join(", ")}`,
      };
    }

    if (fromMatch.matched === toMatch.matched) {
      return {
        ok: false,
        error: `From and To accounts cannot both be <b>${escapeHtml(fromMatch.matched)}</b>.`,
      };
    }

    const notes = [toMatch.rest.join(" ").trim(), explicitNotes]
      .filter(Boolean)
      .join(" | ");

    return {
      ok: true,
      transaction: {
        kind: "transfer",
        date,
        fromAccount: fromMatch.matched,
        toAccount: toMatch.matched,
        amount,
        notes,
      },
    };
  }

  if (command === "/inv") {
    if (tokens.length < 4) {
      return {
        ok: false,
        error:
          "Usage: <code>/inv &lt;buy|sell|paydebt|adddebt&gt; &lt;amount&gt; &lt;asset_or_debt&gt; &lt;account&gt; [notes]</code>",
      };
    }

    const rawType = (tokens[0] ?? "").toLowerCase();
    const mappedType = INV_TYPE_ALIASES[rawType] ?? rawType;
    const txType = matchConfigValue(mappedType, config.portfolioTxTypes);
    if (!txType) {
      return {
        ok: false,
        error: `Unknown type. Use: <code>buy</code>, <code>sell</code>, <code>paydebt</code>, or <code>adddebt</code>.`,
      };
    }

    const amount = parseAmount(tokens[1] ?? "");
    if (!amount) {
      return {
        ok: false,
        error: `Invalid amount: <code>${escapeHtml(tokens[1] ?? "")}</code>.`,
      };
    }

    const targetMatch = consumeConfigToken(
      tokens.slice(2),
      config.portfolioTargets
    );
    if (!targetMatch) {
      return {
        ok: false,
        error: `Unknown asset/debt target. Valid: ${config.portfolioTargets.map(escapeHtml).join(", ")}`,
      };
    }

    const accMatch = consumeConfigToken(targetMatch.rest, config.accounts);
    if (!accMatch) {
      return {
        ok: false,
        error: `Unknown account. Valid: ${config.accounts.map(escapeHtml).join(", ")}`,
      };
    }

    const notes = [accMatch.rest.join(" ").trim(), explicitNotes]
      .filter(Boolean)
      .join(" | ");

    return {
      ok: true,
      transaction: {
        kind: "portfolio",
        date,
        txType,
        target: targetMatch.matched,
        account: accMatch.matched,
        amount,
        notes,
      },
    };
  }

  return { ok: false, error: "Unknown command. Type /help to see all commands." };
}

function applyTextFieldEdit(
  tx: Transaction,
  field: EditableField,
  rawValue: string
): { ok: true; updated: Transaction } | { ok: false; error: string } {
  const value = rawValue.trim();

  if (field === "amount") {
    const parsed = parseAmount(value);
    if (!parsed) {
      return {
        ok: false,
        error: "Invalid amount. Try something like <code>35rb</code> or <code>150000</code>.",
      };
    }
    return { ok: true, updated: { ...tx, amount: parsed } };
  }

  if (field === "date") {
    const parsed = parseDateInput(value);
    if (!parsed) {
      return {
        ok: false,
        error: "Invalid date. Use <code>yyyy-mm-dd</code>, <code>today</code>, or <code>yesterday</code>.",
      };
    }
    return { ok: true, updated: { ...tx, date: parsed } };
  }

  if (field === "notes") {
    const cleaned = value === "-" || value.toLowerCase() === "none" ? "" : value;
    return { ok: true, updated: { ...tx, notes: cleaned } };
  }

  if (field === "allocation" && (tx.kind === "expense" || tx.kind === "income")) {
    if (!value) {
      return { ok: false, error: "Allocation cannot be empty." };
    }
    return { ok: true, updated: { ...tx, allocation: value } };
  }

  return { ok: false, error: "This field cannot be edited as free text." };
}

async function sendDraftPreview(
  userId: number,
  chatId: number,
  transaction: Transaction
): Promise<void> {
  const draftId = shortId();
  const sent = await sendMessage(
    chatId,
    formatPreviewCard(transaction),
    buildPreviewKeyboard(draftId)
  );
  await saveDraft({
    id: draftId,
    userId,
    chatId,
    messageId: sent.message_id,
    transaction,
  });
}

export async function handleIncomingMessage(
  message: TelegramMessage
): Promise<void> {
  const userId = message.from?.id;
  const chatId = message.chat.id;
  const text = message.text?.trim();
  if (!userId || !text) return;

  // 1. Handle slash commands (always cancels any pending text-edit prompt)
  if (text.startsWith("/")) {
    await clearActiveEdit(userId).catch(() => {});

    const [rawCmd = "", ...rest] = text.split(/\s+/);
    const command = rawCmd.split("@")[0]?.toLowerCase() ?? "";
    const argText = rest.join(" ");

    if (command === "/start" || command === "/help") {
      await sendMessage(chatId, formatHelpMessage());
      return;
    }

    if (command === "/sync") {
      await sendChatAction(chatId);
      const config = await fetchSheetConfig(true);
      await sendMessage(
        chatId,
        [
          "🔄 <b>Config synced from Google Sheets!</b>",
          `• Accounts (${config.accounts.length}): ${config.accounts.map(escapeHtml).join(", ")}`,
          `• Expense Categories (${config.expenseCategories.length}): ${config.expenseCategories.map(escapeHtml).join(", ")}`,
          `• Income Categories (${config.incomeCategories.length}): ${config.incomeCategories.map(escapeHtml).join(", ")}`,
          `• Portfolio Targets (${config.portfolioTargets.length}): ${config.portfolioTargets.map(escapeHtml).join(", ")}`,
        ].join("\n")
      );
      return;
    }

    if (command === "/balance") {
      await sendChatAction(chatId);
      const data = await getBalanceSummary();
      await sendMessage(chatId, formatBalanceSummary(data));
      return;
    }

    if (command === "/budget") {
      await sendChatAction(chatId);
      const data = await getBudgetSummary();
      await sendMessage(chatId, formatBudgetSummary(data));
      return;
    }

    if (command === "/networth") {
      await sendChatAction(chatId);
      const data = await getNetWorthSummary();
      await sendMessage(chatId, formatNetWorthSummary(data));
      return;
    }

    if (command === "/summary") {
      await sendChatAction(chatId);
      const data = await getExecutiveSummary();
      await sendMessage(chatId, formatExecutiveSummary(data));
      return;
    }

    if (
      command === "/exp" ||
      command === "/inc" ||
      command === "/tf" ||
      command === "/inv"
    ) {
      await sendChatAction(chatId);
      const config = await fetchSheetConfig();
      const result = parseQuickCommand(command, argText, config);
      if (!result.ok) {
        await sendMessage(chatId, `⚠️ ${result.error}`);
        return;
      }
      await sendDraftPreview(userId, chatId, result.transaction);
      return;
    }

    await sendMessage(
      chatId,
      "Unknown command. Type /help to see available commands."
    );
    return;
  }

  // 2. Check if user is replying to a pending text-edit prompt
  const activeEdit = await getActiveEdit(userId);
  if (activeEdit) {
    const draft = await getDraft(userId, activeEdit.draftId);
    if (!draft) {
      await clearActiveEdit(userId);
      await sendMessage(
        chatId,
        "⏰ That draft has expired. Please send the transaction again."
      );
      return;
    }

    const editResult = applyTextFieldEdit(
      draft.transaction,
      activeEdit.field,
      text
    );
    if (!editResult.ok) {
      await sendMessage(chatId, `⚠️ ${editResult.error}`);
      return;
    }

    await clearActiveEdit(userId);
    await saveDraft({
      ...draft,
      transaction: editResult.updated,
    });

    await editMessageText(
      activeEdit.chatId,
      activeEdit.previewMessageId,
      formatPreviewCard(editResult.updated),
      buildPreviewKeyboard(draft.id)
    ).catch(async () => {
      await sendMessage(
        chatId,
        formatPreviewCard(editResult.updated),
        buildPreviewKeyboard(draft.id)
      );
    });
    return;
  }

  // 3. Natural language parsing via Gemini 3.8 Flash
  await sendChatAction(chatId);
  const config = await fetchSheetConfig();
  const parsed = await parseNaturalLanguageMessage(text, config);
  if (!parsed.ok) {
    await sendMessage(chatId, `💬 ${parsed.clarification}`);
    return;
  }

  await sendDraftPreview(userId, chatId, parsed.transaction);
}
