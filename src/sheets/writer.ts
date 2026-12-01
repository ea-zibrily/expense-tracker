import type { Transaction } from "../types.js";
import { sheetsBatchClear, sheetsBatchGet, sheetsBatchUpdate } from "./client.js";

export interface WritePlan {
  sheetName: "Tracker" | "Portfolio";
  rowNumber: number;
  dateRange: string;
  dataRange: string;
  dateValues: [[string]];
  dataValues: [(string | number)[]];
}

interface TableSpec {
  sheetName: "Tracker" | "Portfolio";
  dateCol: string;
  dataStartCol: string;
  dataEndCol: string;
  firstDataRow: number;
  maxDataRow: number;
}

const TABLE_SPECS: Record<Transaction["kind"], TableSpec> = {
  expense: {
    sheetName: "Tracker",
    dateCol: "A",
    dataStartCol: "C", // Skips B (ARRAYFORMULA Month)
    dataEndCol: "G",
    firstDataRow: 5,
    maxDataRow: 500,
  },
  income: {
    sheetName: "Tracker",
    dateCol: "I",
    dataStartCol: "K", // Skips J (ARRAYFORMULA Month)
    dataEndCol: "O",
    firstDataRow: 5,
    maxDataRow: 500,
  },
  transfer: {
    sheetName: "Tracker",
    dateCol: "Q",
    dataStartCol: "S", // Skips R (ARRAYFORMULA Month)
    dataEndCol: "V",
    firstDataRow: 5,
    maxDataRow: 500,
  },
  portfolio: {
    sheetName: "Portfolio",
    dateCol: "B",
    dataStartCol: "D", // Skips C (ARRAYFORMULA Month)
    dataEndCol: "H",
    firstDataRow: 21,
    maxDataRow: 500,
  },
};

/**
 * Finds the first empty row in a table's Date column.
 */
export function findNextEmptyRow(
  existingDateRows: (string | number | boolean | null)[][] | undefined,
  firstDataRow: number,
  maxDataRow: number
): number {
  const rows = existingDateRows ?? [];
  for (let i = 0; i < rows.length; i++) {
    const cell = rows[i]?.[0];
    if (cell === undefined || cell === null || String(cell).trim() === "") {
      return firstDataRow + i;
    }
  }
  const nextRow = firstDataRow + rows.length;
  if (nextRow > maxDataRow) {
    throw new Error(
      `Table is full (reached max row ${maxDataRow}). Please expand the sheet table range.`
    );
  }
  return nextRow;
}

/**
 * Builds the exact two disjoint ranges for a formula-safe write (never touching Month ARRAYFORMULA).
 */
export function buildWritePlan(tx: Transaction, rowNumber: number): WritePlan {
  const spec = TABLE_SPECS[tx.kind];
  const dateRange = `${spec.sheetName}!${spec.dateCol}${rowNumber}`;
  const dataRange = `${spec.sheetName}!${spec.dataStartCol}${rowNumber}:${spec.dataEndCol}${rowNumber}`;

  switch (tx.kind) {
    case "expense":
    case "income":
      return {
        sheetName: spec.sheetName,
        rowNumber,
        dateRange,
        dataRange,
        dateValues: [[tx.date]],
        dataValues: [[tx.allocation, tx.category, tx.account, tx.amount, tx.notes]],
      };
    case "transfer":
      return {
        sheetName: spec.sheetName,
        rowNumber,
        dateRange,
        dataRange,
        dateValues: [[tx.date]],
        dataValues: [[tx.fromAccount, tx.toAccount, tx.amount, tx.notes]],
      };
    case "portfolio":
      return {
        sheetName: spec.sheetName,
        rowNumber,
        dateRange,
        dataRange,
        dateValues: [[tx.date]],
        dataValues: [[tx.txType, tx.target, tx.account, tx.amount, tx.notes]],
      };
  }
}

export interface WriteResult {
  sheetName: "Tracker" | "Portfolio";
  rowNumber: number;
  ranges: [string, string];
}

export async function writeTransactionToSheet(
  tx: Transaction
): Promise<WriteResult> {
  const spec = TABLE_SPECS[tx.kind];
  const scanRange = `${spec.sheetName}!${spec.dateCol}${spec.firstDataRow}:${spec.dateCol}${spec.maxDataRow}`;
  const [dateColData] = await sheetsBatchGet([scanRange], "FORMATTED_VALUE");
  const nextRow = findNextEmptyRow(
    dateColData?.values,
    spec.firstDataRow,
    spec.maxDataRow
  );

  const plan = buildWritePlan(tx, nextRow);
  await sheetsBatchUpdate([
    { range: plan.dateRange, values: plan.dateValues },
    { range: plan.dataRange, values: plan.dataValues },
  ]);

  return {
    sheetName: plan.sheetName,
    rowNumber: plan.rowNumber,
    ranges: [plan.dateRange, plan.dataRange],
  };
}

/**
 * Safely clears only the two ranges written (never clears the ARRAYFORMULA Month column).
 */
export async function undoTransactionInSheet(
  ranges: [string, string]
): Promise<void> {
  await sheetsBatchClear(ranges);
}
