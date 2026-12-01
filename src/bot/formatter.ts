import type { EditableField, SheetConfig, Transaction } from "../types.js";
import type {
  BalanceSummary,
  BudgetSummary,
  ExecutiveSummary,
  NetWorthSummary,
} from "../sheets/summaries.js";
import { formatIDR, formatPercent } from "../utils/currency.js";
import type { InlineKeyboardButton, InlineKeyboardMarkup } from "./telegram.js";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function kindTitle(tx: Transaction): string {
  switch (tx.kind) {
    case "expense":
      return "💸 Expense";
    case "income":
      return "💰 Income";
    case "transfer":
      return "🔄 Account Transfer";
    case "portfolio":
      return "📈 Portfolio / Debt";
  }
}

export function formatTransactionDetails(tx: Transaction): string {
  const lines: string[] = [
    `• <b>Date:</b> <code>${escapeHtml(tx.date)}</code>`,
  ];

  switch (tx.kind) {
    case "expense":
    case "income":
      lines.push(`• <b>Allocation:</b> ${escapeHtml(tx.allocation)}`);
      lines.push(`• <b>Category:</b> ${escapeHtml(tx.category)}`);
      lines.push(`• <b>Account:</b> ${escapeHtml(tx.account)}`);
      lines.push(`• <b>Amount:</b> <b>${formatIDR(tx.amount)}</b>`);
      if (tx.notes) lines.push(`• <b>Notes:</b> ${escapeHtml(tx.notes)}`);
      break;
    case "transfer":
      lines.push(`• <b>From:</b> ${escapeHtml(tx.fromAccount)}`);
      lines.push(`• <b>To:</b> ${escapeHtml(tx.toAccount)}`);
      lines.push(`• <b>Amount:</b> <b>${formatIDR(tx.amount)}</b>`);
      if (tx.notes) lines.push(`• <b>Notes:</b> ${escapeHtml(tx.notes)}`);
      break;
    case "portfolio":
      lines.push(`• <b>Type:</b> ${escapeHtml(tx.txType)}`);
      lines.push(`• <b>Asset / Target:</b> ${escapeHtml(tx.target)}`);
      lines.push(`• <b>Account:</b> ${escapeHtml(tx.account)}`);
      lines.push(`• <b>Amount:</b> <b>${formatIDR(tx.amount)}</b>`);
      if (tx.notes) lines.push(`• <b>Notes:</b> ${escapeHtml(tx.notes)}`);
      break;
  }

  return lines.join("\n");
}

export function formatPreviewCard(tx: Transaction): string {
  return [
    `<b>${kindTitle(tx)} — Preview</b>`,
    "",
    formatTransactionDetails(tx),
    "",
    "<i>Confirm to save to Expense Tracker - 2026:</i>",
  ].join("\n");
}

export function buildPreviewKeyboard(draftId: string): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: "✅ Confirm", callback_data: `c:${draftId}` },
        { text: "✏️ Edit", callback_data: `e:${draftId}` },
        { text: "❌ Cancel", callback_data: `x:${draftId}` },
      ],
    ],
  };
}

export function buildEditMenuKeyboard(
  draftId: string,
  tx: Transaction
): InlineKeyboardMarkup {
  const buttons: InlineKeyboardButton[] = [];

  if (tx.kind === "expense" || tx.kind === "income") {
    buttons.push(
      { text: "🏷️ Category", callback_data: `ef:${draftId}:category` },
      { text: "🏦 Account", callback_data: `ef:${draftId}:account` },
      { text: "💵 Amount", callback_data: `ef:${draftId}:amount` },
      { text: "📝 Allocation", callback_data: `ef:${draftId}:allocation` },
      { text: "📅 Date", callback_data: `ef:${draftId}:date` },
      { text: "🗒️ Notes", callback_data: `ef:${draftId}:notes` }
    );
  } else if (tx.kind === "transfer") {
    buttons.push(
      { text: "📤 From Account", callback_data: `ef:${draftId}:fromAccount` },
      { text: "📥 To Account", callback_data: `ef:${draftId}:toAccount` },
      { text: "💵 Amount", callback_data: `ef:${draftId}:amount` },
      { text: "📅 Date", callback_data: `ef:${draftId}:date` },
      { text: "🗒️ Notes", callback_data: `ef:${draftId}:notes` }
    );
  } else {
    buttons.push(
      { text: "🔁 Type", callback_data: `ef:${draftId}:txType` },
      { text: "🎯 Asset / Debt", callback_data: `ef:${draftId}:target` },
      { text: "🏦 Account", callback_data: `ef:${draftId}:account` },
      { text: "💵 Amount", callback_data: `ef:${draftId}:amount` },
      { text: "📅 Date", callback_data: `ef:${draftId}:date` },
      { text: "🗒️ Notes", callback_data: `ef:${draftId}:notes` }
    );
  }

  const rows: InlineKeyboardButton[][] = [];
  for (let i = 0; i < buttons.length; i += 2) {
    rows.push(buttons.slice(i, i + 2));
  }
  rows.push([{ text: "⬅️ Back to Preview", callback_data: `b:${draftId}` }]);

  return { inline_keyboard: rows };
}

export function getPickerOptionsForField(
  field: EditableField,
  tx: Transaction,
  config: SheetConfig
): string[] | null {
  switch (field) {
    case "category":
      return tx.kind === "income"
        ? config.incomeCategories
        : config.expenseCategories;
    case "account":
    case "fromAccount":
    case "toAccount":
      return config.accounts;
    case "txType":
      return config.portfolioTxTypes;
    case "target":
      return config.portfolioTargets;
    default:
      return null;
  }
}

export function buildPickerKeyboard(
  draftId: string,
  field: EditableField,
  options: string[]
): InlineKeyboardMarkup {
  const rows: InlineKeyboardButton[][] = [];
  for (let i = 0; i < options.length; i += 2) {
    const chunk = options.slice(i, i + 2).map((label, offset) => ({
      text: label,
      callback_data: `ev:${draftId}:${field}:${i + offset}`,
    }));
    rows.push(chunk);
  }
  rows.push([{ text: "⬅️ Back", callback_data: `e:${draftId}` }]);
  return { inline_keyboard: rows };
}

export function formatSavedCard(
  tx: Transaction,
  sheetName: string,
  rowNumber: number
): string {
  return [
    `✅ <b>Saved to ${escapeHtml(sheetName)} (Row ${rowNumber})</b>`,
    "",
    formatTransactionDetails(tx),
  ].join("\n");
}

export function buildUndoKeyboard(saveId: string): InlineKeyboardMarkup {
  return {
    inline_keyboard: [[{ text: "↩️ Undo", callback_data: `u:${saveId}` }]],
  };
}

export function formatBalanceSummary(data: BalanceSummary): string {
  const lines = ["🏦 <b>Live Account Balances</b>", ""];
  for (const row of data.accounts) {
    lines.push(`• <b>${escapeHtml(row.account)}:</b> ${formatIDR(row.balance)}`);
  }
  lines.push("");
  lines.push(`💵 <b>Total Liquid:</b> <b>${formatIDR(data.totalLiquid)}</b>`);
  return lines.join("\n");
}

function budgetBadge(ratio: number): string {
  if (ratio > 1) return "🔴";
  if (ratio >= 0.8) return "🟡";
  return "🟢";
}

export function formatBudgetSummary(data: BudgetSummary): string {
  const lines = [
    `📊 <b>Budget vs. Actual</b> (<i>${escapeHtml(data.filterMonth)}</i>)`,
    "",
  ];
  for (const row of data.rows) {
    const badge = budgetBadge(row.usedRatio);
    lines.push(
      `${badge} <b>${escapeHtml(row.category)}</b>: ${formatIDR(row.actual)} / ${formatIDR(row.budget)} (${formatPercent(row.usedRatio)})`
    );
  }
  lines.push("");
  lines.push(
    `<b>Total:</b> ${formatIDR(data.totalActual)} / ${formatIDR(data.totalBudget)} (${formatPercent(data.totalUsedRatio)})`
  );
  lines.push(`<b>Remaining:</b> ${formatIDR(data.totalRemaining)}`);
  return lines.join("\n");
}

export function formatNetWorthSummary(data: NetWorthSummary): string {
  const pnlSign = data.unrealizedPnL >= 0 ? "+" : "";
  const lines = [
    "💎 <b>Net Worth & Portfolio (Live)</b>",
    "",
    `🏆 <b>Net Worth:</b> <b>${formatIDR(data.netWorth)}</b>`,
    `• Liquid Balances: ${formatIDR(data.liquidBalances)}`,
    `• Portfolio Value: ${formatIDR(data.portfolioValue)} (${pnlSign}${formatIDR(data.unrealizedPnL)} P&amp;L)`,
    `• Total Debt: ${formatIDR(data.totalDebt)}`,
  ];

  if (data.assets.length > 0) {
    lines.push("", "<b>Investments:</b>");
    for (const a of data.assets) {
      const sign = a.gainLoss >= 0 ? "+" : "";
      lines.push(
        `• <b>${escapeHtml(a.asset)}:</b> ${formatIDR(a.currentValue)} (${sign}${formatPercent(a.returnRatio)})`
      );
    }
  }

  const activeDebts = data.debts.filter((d) => d.remaining > 0);
  if (activeDebts.length > 0) {
    lines.push("", "<b>Active Liabilities:</b>");
    for (const d of activeDebts) {
      lines.push(`• <b>${escapeHtml(d.name)}:</b> ${formatIDR(d.remaining)}`);
    }
  }

  return lines.join("\n");
}

export function formatExecutiveSummary(data: ExecutiveSummary): string {
  const cashflowIcon = data.netCashflow >= 0 ? "🟢" : "🔴";
  return [
    `📈 <b>Overview Summary</b> (<i>${escapeHtml(data.filterMonth)}</i>)`,
    "",
    `• <b>Total Income:</b> ${formatIDR(data.totalIncome)}`,
    `• <b>Total Expense:</b> ${formatIDR(data.totalExpense)}`,
    `• ${cashflowIcon} <b>Net Cashflow:</b> ${formatIDR(data.netCashflow)}`,
    `• <b>Savings Rate:</b> ${formatPercent(data.savingsRate)}`,
    `• <b>Net Worth (Live):</b> <b>${formatIDR(data.netWorth)}</b>`,
    "",
    `• <b>Top Expense:</b> ${escapeHtml(data.topExpense)}`,
    `• <b>Avg Monthly Expense:</b> ${formatIDR(data.avgMonthlyExpense)}`,
  ].join("\n");
}

export function formatHelpMessage(): string {
  return [
    "🤖 <b>Expense Tracker — 2026 Bot (v2.0)</b>",
    "",
    "<b>1. Natural Language (Just type normally!)</b>",
    "• <code>kopi kenangan 35rb gopay</code>",
    "• <code>makan siang 45k bca kemarin</code>",
    "• <code>gajian 15jt masuk bca</code>",
    "• <code>tf 500rb bca ke gopay</code>",
    "• <code>beli saham 1jt dari bca</code>",
    "• <code>bayar cc 2jt pakai mandiri</code>",
    "",
    "<b>2. Quick Slash Commands</b>",
    "• <code>/exp &lt;amount&gt; &lt;category&gt; &lt;account&gt; &lt;allocation&gt; [| notes]</code>",
    "• <code>/inc &lt;amount&gt; &lt;category&gt; &lt;account&gt; &lt;allocation&gt; [| notes]</code>",
    "• <code>/tf &lt;amount&gt; &lt;from&gt; &lt;to&gt; [notes]</code>",
    "• <code>/inv &lt;buy|sell|paydebt|adddebt&gt; &lt;amount&gt; &lt;target&gt; &lt;account&gt; [notes]</code>",
    "",
    "<b>3. Live Summaries & Sync</b>",
    "• /balance — Live account balances",
    "• /budget — Budget vs. Actual status",
    "• /networth — Net Worth, Portfolio &amp; Debt",
    "• /summary — Executive Overview KPIs",
    "• /sync — Refresh categories &amp; accounts from Config tab",
  ].join("\n");
}
