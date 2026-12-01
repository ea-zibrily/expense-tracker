import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatIDR, parseAmount } from "../src/utils/currency.js";
import { parseDateInput } from "../src/utils/date.js";
import { buildWritePlan, findNextEmptyRow } from "../src/sheets/writer.js";
import { parseQuickCommand } from "../src/bot/commands.js";
import type { SheetConfig } from "../src/types.js";

const MOCK_CONFIG: SheetConfig = {
  accounts: ["BCA", "Mandiri", "Jago", "GoPay", "ShopeePay", "Cash"],
  expenseCategories: [
    "Food",
    "Snack",
    "Entertainment",
    "Transportation",
    "Shopping",
    "Health",
    "Pet",
    "Utility",
    "Tax",
    "Misc",
  ],
  incomeCategories: ["Salary", "Side hustle", "Bonus", "Misc"],
  portfolioAssets: ["Pasar Uang", "Obligasi", "Saham", "Emas"],
  portfolioTxTypes: [
    "Buy / Deposit",
    "Sell / Withdraw",
    "Debt Payment",
    "Add Debt",
  ],
  portfolioTargets: [
    "Pasar Uang",
    "Obligasi",
    "Saham",
    "Emas",
    "Credit Card BCA",
  ],
  fetchedAt: Date.now(),
};

describe("currency utils", () => {
  it("parses IDR shorthand and formatted values", () => {
    assert.equal(parseAmount("35rb"), 35_000);
    assert.equal(parseAmount("35k"), 35_000);
    assert.equal(parseAmount("35.5rb"), 35_500);
    assert.equal(parseAmount("1.5jt"), 1_500_000);
    assert.equal(parseAmount("1,5juta"), 1_500_000);
    assert.equal(parseAmount("Rp 250.000"), 250_000);
    assert.equal(parseAmount("12000"), 12_000);
    assert.equal(parseAmount("0"), null);
    assert.equal(parseAmount("abc"), null);
  });

  it("formats IDR cleanly", () => {
    assert.equal(formatIDR(35_000), "Rp35.000");
    assert.equal(formatIDR(-125_000), "-Rp125.000");
    assert.equal(formatIDR(0), "Rp0");
  });
});

describe("date utils", () => {
  it("normalizes valid dates and rejects invalid ones", () => {
    assert.equal(parseDateInput("2026-12-01"), "2026-12-01");
    assert.equal(parseDateInput("01/12/2026"), "2026-12-01");
    assert.equal(parseDateInput("5-3-2026"), "2026-03-05");
    assert.equal(parseDateInput("2026-02-30"), null);
    assert.equal(parseDateInput("not-a-date"), null);
  });
});

describe("formula-safe sheet writer", () => {
  it("finds first empty row including gaps", () => {
    assert.equal(findNextEmptyRow(undefined, 5, 500), 5);
    assert.equal(findNextEmptyRow([["2026-12-01"], ["2026-12-01"]], 5, 500), 7);
    assert.equal(findNextEmptyRow([["2026-12-01"], [""], ["2026-12-02"]], 5, 500), 6);
  });

  it("skips ARRAYFORMULA Month columns for all 4 transaction types", () => {
    const exp = buildWritePlan(
      {
        kind: "expense",
        date: "2026-12-01",
        allocation: "Kopi",
        category: "Snack",
        account: "GoPay",
        amount: 35_000,
        notes: "",
      },
      12
    );
    assert.equal(exp.dateRange, "Tracker!A12");
    assert.equal(exp.dataRange, "Tracker!C12:G12"); // Skips B12!

    const inc = buildWritePlan(
      {
        kind: "income",
        date: "2026-12-01",
        allocation: "Gaji",
        category: "Salary",
        account: "BCA",
        amount: 15_000_000,
        notes: "",
      },
      8
    );
    assert.equal(inc.dateRange, "Tracker!I8");
    assert.equal(inc.dataRange, "Tracker!K8:O8"); // Skips J8!

    const tf = buildWritePlan(
      {
        kind: "transfer",
        date: "2026-12-01",
        fromAccount: "BCA",
        toAccount: "GoPay",
        amount: 500_000,
        notes: "Topup",
      },
      6
    );
    assert.equal(tf.dateRange, "Tracker!Q6");
    assert.equal(tf.dataRange, "Tracker!S6:V6"); // Skips R6!

    const inv = buildWritePlan(
      {
        kind: "portfolio",
        date: "2026-12-01",
        txType: "Buy / Deposit",
        target: "Saham",
        account: "BCA",
        amount: 1_000_000,
        notes: "BBCA",
      },
      25
    );
    assert.equal(inv.dateRange, "Portfolio!B25");
    assert.equal(inv.dataRange, "Portfolio!D25:H25"); // Skips C25!
  });
});

describe("quick slash commands", () => {
  it("parses /exp with shorthand amount and notes", () => {
    const res = parseQuickCommand(
      "/exp",
      "35rb snack gopay Kopi Kenangan | iced latte",
      MOCK_CONFIG
    );
    assert.equal(res.ok, true);
    if (res.ok && res.transaction.kind === "expense") {
      assert.equal(res.transaction.amount, 35_000);
      assert.equal(res.transaction.category, "Snack");
      assert.equal(res.transaction.account, "GoPay");
      assert.equal(res.transaction.allocation, "Kopi Kenangan");
      assert.equal(res.transaction.notes, "iced latte");
    }
  });

  it("parses /inc with multi-word category 'Side hustle'", () => {
    const res = parseQuickCommand(
      "/inc",
      "2.5jt side hustle bca Freelance Web",
      MOCK_CONFIG
    );
    assert.equal(res.ok, true);
    if (res.ok && res.transaction.kind === "income") {
      assert.equal(res.transaction.category, "Side hustle");
      assert.equal(res.transaction.account, "BCA");
      assert.equal(res.transaction.amount, 2_500_000);
      assert.equal(res.transaction.allocation, "Freelance Web");
    }
  });

  it("parses /inv with multi-word asset 'Pasar Uang'", () => {
    const res = parseQuickCommand(
      "/inv",
      "buy 1jt pasar uang bca Bibit RDPU",
      MOCK_CONFIG
    );
    assert.equal(res.ok, true);
    if (res.ok && res.transaction.kind === "portfolio") {
      assert.equal(res.transaction.txType, "Buy / Deposit");
      assert.equal(res.transaction.target, "Pasar Uang");
      assert.equal(res.transaction.account, "BCA");
      assert.equal(res.transaction.amount, 1_000_000);
      assert.equal(res.transaction.notes, "Bibit RDPU");
    }
  });

  it("rejects transfer to same account", () => {
    const res = parseQuickCommand("/tf", "500rb bca bca", MOCK_CONFIG);
    assert.equal(res.ok, false);
  });
});
