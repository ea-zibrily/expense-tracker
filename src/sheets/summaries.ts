import { sheetsBatchGet } from "./client.js";

function toNum(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toStr(v: unknown): string {
  return String(v ?? "").trim();
}

export interface AccountBalanceRow {
  account: string;
  initial: number;
  inflow: number;
  outflow: number;
  balance: number;
}

export interface BalanceSummary {
  accounts: AccountBalanceRow[];
  totalLiquid: number;
}

export async function getBalanceSummary(): Promise<BalanceSummary> {
  const [range] = await sheetsBatchGet(["Overview!B10:F16"], "UNFORMATTED_VALUE");
  const rows = range?.values ?? [];

  const accounts: AccountBalanceRow[] = [];
  let totalLiquid = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    const name = toStr(row[0]);
    if (!name) continue;
    if (i === 6 || name.toLowerCase().startsWith("total")) {
      totalLiquid = toNum(row[4]);
    } else {
      accounts.push({
        account: name,
        initial: toNum(row[1]),
        inflow: toNum(row[2]),
        outflow: toNum(row[3]),
        balance: toNum(row[4]),
      });
    }
  }

  return { accounts, totalLiquid };
}

export interface BudgetRow {
  category: string;
  budget: number;
  actual: number;
  remaining: number;
  usedRatio: number;
}

export interface BudgetSummary {
  filterMonth: string;
  rows: BudgetRow[];
  totalBudget: number;
  totalActual: number;
  totalRemaining: number;
  totalUsedRatio: number;
}

export async function getBudgetSummary(): Promise<BudgetSummary> {
  const [monthRange, tableRange] = await sheetsBatchGet(
    ["Overview!C3", "Overview!B26:F38"],
    "UNFORMATTED_VALUE"
  );

  const filterMonth = toStr(monthRange?.values?.[0]?.[0]) || "All Year";
  const table = tableRange?.values ?? [];

  const rows: BudgetRow[] = [];
  let totalBudget = 0;
  let totalActual = 0;
  let totalRemaining = 0;
  let totalUsedRatio = 0;

  for (let i = 0; i < table.length; i++) {
    const r = table[i];
    if (!r) continue;
    const category = toStr(r[0]);
    if (!category) continue;

    if (i === 12 || category.toLowerCase().startsWith("total")) {
      totalBudget = toNum(r[1]);
      totalActual = toNum(r[2]);
      totalRemaining = toNum(r[3]);
      totalUsedRatio = toNum(r[4]);
    } else {
      rows.push({
        category,
        budget: toNum(r[1]),
        actual: toNum(r[2]),
        remaining: toNum(r[3]),
        usedRatio: toNum(r[4]),
      });
    }
  }

  return {
    filterMonth,
    rows,
    totalBudget,
    totalActual,
    totalRemaining,
    totalUsedRatio,
  };
}

export interface AssetRow {
  asset: string;
  costBasis: number;
  currentValue: number;
  gainLoss: number;
  returnRatio: number;
}

export interface DebtRow {
  name: string;
  initial: number;
  paid: number;
  remaining: number;
}

export interface NetWorthSummary {
  liquidBalances: number;
  portfolioValue: number;
  totalDebt: number;
  unrealizedPnL: number;
  netWorth: number;
  assets: AssetRow[];
  debts: DebtRow[];
}

export async function getNetWorthSummary(): Promise<NetWorthSummary> {
  const [kpiRow, assetTable, debtTable] = await sheetsBatchGet(
    ["Portfolio!B6:J6", "Portfolio!B10:H14", "Portfolio!J10:M16"],
    "UNFORMATTED_VALUE"
  );

  // Portfolio!B6:J6 -> index 0=B6(Liquid), 2=D6(Portfolio), 4=F6(Debt), 5=G6(PnL), 8=J6(NetWorth)
  const kpi = kpiRow?.values?.[0] ?? [];
  const liquidBalances = toNum(kpi[0]);
  const portfolioValue = toNum(kpi[2]);
  const totalDebt = toNum(kpi[4]);
  const unrealizedPnL = toNum(kpi[5]);
  const netWorth = toNum(kpi[8]);

  const assets: AssetRow[] = [];
  for (const r of (assetTable?.values ?? []).slice(0, 4)) {
    const asset = toStr(r?.[0]);
    if (!asset) continue;
    const costBasis = toNum(r?.[3]);
    const rawCurrent = r?.[4];
    const currentValue =
      rawCurrent === undefined || rawCurrent === null || toStr(rawCurrent) === ""
        ? costBasis
        : toNum(rawCurrent);
    assets.push({
      asset,
      costBasis,
      currentValue,
      gainLoss: toNum(r?.[5]),
      returnRatio: toNum(r?.[6]),
    });
  }

  const debts: DebtRow[] = [];
  for (const r of (debtTable?.values ?? []).slice(0, 6)) {
    const name = toStr(r?.[0]);
    if (!name) continue;
    debts.push({
      name,
      initial: toNum(r?.[1]),
      paid: toNum(r?.[2]),
      remaining: toNum(r?.[3]),
    });
  }

  return {
    liquidBalances,
    portfolioValue,
    totalDebt,
    unrealizedPnL,
    netWorth,
    assets,
    debts,
  };
}

export interface ExecutiveSummary {
  filterMonth: string;
  totalIncome: number;
  totalExpense: number;
  savingsRate: number;
  netCashflow: number;
  netWorth: number;
  topExpense: string;
  avgMonthlyExpense: number;
}

export async function getExecutiveSummary(): Promise<ExecutiveSummary> {
  const [monthRange, kpiRange, insightsRange] = await sheetsBatchGet(
    ["Overview!C3", "Overview!B6:L6", "Overview!L17:M17"],
    "UNFORMATTED_VALUE"
  );

  const filterMonth = toStr(monthRange?.values?.[0]?.[0]) || "All Year";
  // Overview!B6:L6 -> 0=B6(Income), 2=D6(Expense), 4=F6(SavingsRate), 6=H6(NetCashflow), 10=L6(NetWorth)
  const kpi = kpiRange?.values?.[0] ?? [];
  const insights = insightsRange?.values?.[0] ?? [];

  return {
    filterMonth,
    totalIncome: toNum(kpi[0]),
    totalExpense: toNum(kpi[2]),
    savingsRate: toNum(kpi[4]),
    netCashflow: toNum(kpi[6]),
    netWorth: toNum(kpi[10]),
    topExpense: toStr(insights[0]) || "—",
    avgMonthlyExpense: toNum(insights[1]),
  };
}
