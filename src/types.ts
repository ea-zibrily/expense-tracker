export type TransactionKind = "expense" | "income" | "transfer" | "portfolio";

export interface ExpenseTransaction {
  kind: "expense";
  date: string; // yyyy-mm-dd (Asia/Jakarta)
  allocation: string;
  category: string;
  account: string;
  amount: number;
  notes: string;
}

export interface IncomeTransaction {
  kind: "income";
  date: string;
  allocation: string;
  category: string;
  account: string;
  amount: number;
  notes: string;
}

export interface TransferTransaction {
  kind: "transfer";
  date: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  notes: string;
}

export interface PortfolioTransaction {
  kind: "portfolio";
  date: string;
  txType: string; // Buy / Deposit | Sell / Withdraw | Debt Payment | Add Debt
  target: string; // Asset or Debt name from Config!L3:L12
  account: string;
  amount: number;
  notes: string;
}

export type Transaction =
  | ExpenseTransaction
  | IncomeTransaction
  | TransferTransaction
  | PortfolioTransaction;

export type EditableField =
  | "date"
  | "allocation"
  | "category"
  | "account"
  | "fromAccount"
  | "toAccount"
  | "txType"
  | "target"
  | "amount"
  | "notes";

export interface DraftRecord {
  id: string;
  userId: number;
  chatId: number;
  messageId?: number;
  transaction: Transaction;
  createdAt: number;
  expiresAt: number;
}

export interface ActiveEditSession {
  draftId: string;
  field: EditableField;
  chatId: number;
  previewMessageId: number;
  expiresAt: number;
}

export interface SavedRecord {
  id: string;
  userId: number;
  sheetName: "Tracker" | "Portfolio";
  rowNumber: number;
  ranges: [string, string];
  transaction: Transaction;
  savedAt: number;
  expiresAt: number;
}

export interface SheetConfig {
  accounts: string[];
  expenseCategories: string[];
  incomeCategories: string[];
  portfolioAssets: string[];
  portfolioTxTypes: string[];
  portfolioTargets: string[]; // Assets + active Debt names from Config!L3:L12
  fetchedAt: number;
}
