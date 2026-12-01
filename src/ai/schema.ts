import type { SheetConfig, Transaction } from "../types.js";

export interface RawAIParseOutput {
  kind: "expense" | "income" | "transfer" | "portfolio" | "clarification";
  date?: string;
  allocation?: string;
  category?: string;
  account?: string;
  fromAccount?: string;
  toAccount?: string;
  txType?: string;
  target?: string;
  amount?: number;
  notes?: string;
  clarification?: string;
}

export type ParseResult =
  | { ok: true; transaction: Transaction }
  | { ok: false; clarification: string };

export function buildParseResponseSchema(config: SheetConfig) {
  return {
    type: "object",
    properties: {
      kind: {
        type: "string",
        enum: ["expense", "income", "transfer", "portfolio", "clarification"],
        description:
          "Transaction type, or 'clarification' if required details (like amount) are missing or ambiguous.",
      },
      date: {
        type: "string",
        description: "Transaction date in yyyy-mm-dd format (Asia/Jakarta).",
      },
      allocation: {
        type: "string",
        description:
          "Short merchant or item title for expense/income (e.g. 'Kopi Kenangan', 'Gaji Desember').",
      },
      category: {
        type: "string",
        description: `Exact category label from Expense Categories (${config.expenseCategories.join(", ")}) or Income Categories (${config.incomeCategories.join(", ")}).`,
      },
      account: {
        type: "string",
        description: `Exact liquid account from: ${config.accounts.join(", ")}.`,
      },
      fromAccount: {
        type: "string",
        description: `For transfers: source account from ${config.accounts.join(", ")}.`,
      },
      toAccount: {
        type: "string",
        description: `For transfers: destination account from ${config.accounts.join(", ")}.`,
      },
      txType: {
        type: "string",
        description: `For portfolio/debt: exact type from ${config.portfolioTxTypes.join(", ")}.`,
      },
      target: {
        type: "string",
        description: `For portfolio/debt: exact asset or debt name from ${config.portfolioTargets.join(", ")}.`,
      },
      amount: {
        type: "number",
        description:
          "Positive integer amount in Indonesian Rupiah (IDR). Convert shorthand like 35rb -> 35000, 1.5jt -> 1500000.",
      },
      notes: {
        type: "string",
        description: "Optional extra notes (empty string if none).",
      },
      clarification: {
        type: "string",
        description:
          "Only when kind='clarification': brief, friendly question asking for the missing detail.",
      },
    },
    required: ["kind"],
  };
}
