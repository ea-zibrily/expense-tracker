# Product Requirements Document (PRD): Expense Tracker - 2026

| Field | Details |
| :--- | :--- |
| **Product Name** | `Expense Tracker - 2026` |
| **Version** | v1.1 (Live) |
| **Platform** | Google Sheets (Sheets-First System) |
| **Drive Folder** | [Expense Tracker](https://drive.google.com/drive/folders/1vVY2FShHwnIcbKA54JsgfpOrVAT2dk_3) |
| **Live Spreadsheet** | [Expense Tracker - 2026](https://docs.google.com/spreadsheets/d/1b1et1ba53_KPVURtHdsfn3ElnR93g9XHNbPduxaha9s/edit) |
| **Reference Sheet** | [Money Tracker - Sheet (Example)](https://docs.google.com/spreadsheets/d/1d8AxfqlvHmnUvqI2WiF2wZLwvCKC1z-bsX8vY4sKTik/edit) |
| **Currency & Locale** | Indonesian Rupiah (`IDR` / `Rp`) — `Asia/Jakarta` (WIB) |
| **Last Updated** | 2026-11-30 |

---

## 1. Background & Problem Statement

v1.0 established a clean, error-free daily cashflow tracker (`Overview`, `Tracker`, `Config`) with live multi-account balances and annual cashflow visibility. As usage matures, two core personal-finance needs remain unsolved in v1.0:

1. **No Spending Guardrails (Budgeting):** Seeing actual spending by category is helpful retroactively, but without monthly budget caps, remaining allowances, and visual overspend alerts, it is hard to control category spend mid-month.
2. **Incomplete Wealth Picture (Investments, Debt & Net Worth):** Moving funds from a liquid account (e.g., `BCA`) into fluctuating investments (`Pasar Uang`, `Obligasi`, `Saham`, `Emas`) had no dedicated home—either distorting expense totals or disappearing from the dashboard—and liabilities/debt were not tracked to compute true **Net Worth**.

---

## 2. Goals & Objectives (v1.1)

- **Actionable Monthly Budgeting:** Configure a monthly budget cap per Expense Category in `Config` and track `Budget vs. Actual`, `Remaining`, and `Used %` on `Overview` with clear Green / Amber / Red status alerts.
- **Smart `All Year` Budget Scaling:** When `Filter Month` (`C3`) is `All Year`, automatically scale monthly budgets by the **number of active months** (`MAX(1, active months)`) rather than a static `12×`, keeping year-to-date budget utilization accurate.
- **Dedicated `Portfolio` Tab (Hybrid Model):** Track investments (`Pasar Uang`, `Obligasi`, `Saham`, `Emas`) via a dedicated **Portfolio Transactions** log (`Buy / Deposit` & `Sell / Withdraw`) that auto-updates both liquid account balances on `Overview` and asset Cost Basis on `Portfolio`, paired with manual **Current Value** snapshots to handle daily market price fluctuations and compute Unrealized P&L.
- **Simple Debt Tracking & Live Net Worth:** Maintain a lightweight manual **Liabilities / Debt** snapshot table on `Portfolio` and surface live **Net Worth** (`Liquid Balances + Portfolio Value − Total Debt`) prominently on both `Portfolio` and `Overview`.
- **Non-Disruptive Upgrade:** Preserve all v1.0 data, formulas, and Bento visual rhythm (`Lexend`, hidden gridlines, `28px` rows, pastel badges).

---

## 3. Scope

### 3.1 Delivered in v1.0 (Baseline)
1. **Three Cohesive Tabs (`Overview`, `Tracker`, `Config`):** Bento dashboard, separate Expense/Income/Transfer tables with auto-`Month` formulas, dropdowns, pastel badges, Live Account Balances, Donut & Column charts.
2. **Accounts (6):** `BCA`, `Mandiri`, `Jago`, `GoPay`, `ShopeePay`, `Cash`.
3. **Categories:**
   - **Expense (12 Dynamic Slots — 10 active + 2 spare):** `Food`, `Snack`, `Entertainment`, `Transportation`, `Shopping`, `Health`, `Pet`, `Utility`, `Tax`, `Misc` (+ 2 blank spare slots with automatic slot-based pastel badges).
   - **Income (4):** `Salary`, `Side hustle`, `Bonus`, `Misc`

### 3.2 Added in v1.1
1. **Monthly Budget Limits (`Config` + `Overview`):**
   - `Monthly Budget (Rp)` column alongside Expense Categories in `Config`.
   - **Budget vs. Actual** Bento card on `Overview` (`Category`, `Budget`, `Actual`, `Remaining`, `Used %`) with conditional alerts:
     - **Green (`On Track`):** `< 80%`
     - **Amber (`Near Limit`):** `80% – 100%`
     - **Red (`Over Budget`):** `> 100%` (and negative `Remaining`)
   - Scales budget by active months (`MAX(1, COUNTIF(active expense months))`) when `Filter Month = All Year`, and `1×` when a single month is selected.
2. **Dedicated `Portfolio` Tab:**
   - **5 Bento KPI Cards:** `Liquid Balances`, `Portfolio Value`, `Total Debt`, `Unrealized P&L`, and **`Net Worth (Live)`** hero card.
   - **Investment Portfolio Summary:** `Pasar Uang`, `Obligasi`, `Saham`, `Emas` with `Initial Value`, `Net Contributed`, `Cost Basis`, manual `Current Value (Rp)` snapshot, `Gain / Loss (Rp)`, and `Return (%)`. Falls back to `Cost Basis` for Net Worth if `Current Value` is left blank.
   - **Liabilities / Debt Paydown:** Tracks `Debt Name`, `Initial (Rp)`, auto-calculated `Paid (Rp)`, and auto-calculated `Remaining (Rp)` (`Initial + Add Debt − Paid`) + `Total Debt`.
   - **Portfolio Transactions Log:** Dedicated `Date`, `Month` (auto-formula), `Type` (`Buy / Deposit` / `Sell / Withdraw` / `Debt Payment` / `Add Debt`), `Asset / Target` (auto-combined Assets + active Debt names), `Account`, `Amount (Rp)`, `Notes` table auto-linked to `Overview` Account Balances and `Portfolio` Debt Paydown.
   - **Asset Allocation Donut Chart:** Visual breakdown of portfolio holdings by asset class.
3. **`Overview` Net Worth & Layout Integration:**
   - Upgrade top-right hero KPI (`L5:M6`) to **`Net Worth (Live)`** (while `Total Liquid Balance` remains directly underneath in `Account Balances`).
   - Place **Budget vs. Actual** (`B20:F30`) directly below `Account Balances`, paired flush with the Expense Breakdown Donut Chart (`H20`).
   - Add a **Portfolio Overview** row (`Rows 33–39`, framed by horizontal line separators at Rows `31` & `40`) with **Portfolio Assets** (`B33:F39`), **Net Worth Breakdown** (`H33:J38`), and **Portfolio Performance** (`L33:M38`).
   - Place **2026 Monthly Cashflow Summary** (`B42:F56`) side-by-side with the **2026 Monthly Income vs. Expense Column Chart** (`H42`).

### 3.3 Version Roadmap

| Version | Theme | Features |
| :--- | :--- | :--- |
| **v1.0** *(Shipped)* | **Core Tracker & Overview** | `Overview`, `Tracker`, `Config` tabs; separate Expense/Income/Transfer tables; Month filter; Live Account Balances; Donut & Column charts; Lexend Bento theme & pastel color badges. |
| **v1.1** *(Current)* | **Budget Limits, Portfolio & Net Worth** | • Monthly Budget Limits per Expense Category in `Config` + `Budget vs. Actual` with active-month scaling & Green/Amber/Red alerts on `Overview`.<br>• Dedicated `Portfolio` tab with hybrid Investment tracking (`Pasar Uang`, `Obligasi`, `Saham`, `Emas`), `Portfolio Transactions` linked to liquid accounts, simple Debt snapshot, Asset Allocation chart, and live **Net Worth** on `Portfolio` & `Overview`. |
| **v2.0** *(Future)* | **Chat Bot Quick-Entry** | • **Telegram or WhatsApp Bot:** Direct chat-based logging (natural text or quick command) appending rows to `Tracker` / `Portfolio` via Google Sheets API / Apps Script.<br>• Optional bot commands for instant balances, budget status, and net worth summaries. |

---

## 4. Functional Requirements

### FR-1: `Config` Sheet (Master Data, Budgets & Portfolio Defaults)
- **Accounts & Initial Balances (`A1:C9`):** 6 liquid accounts + initial balances + total.
- **Portfolio Assets & Initial Values (`A11:C17`):** Placed directly below Accounts & Initial Balances — `Pasar Uang`, `Obligasi`, `Saham`, `Emas` with asset types, 2026 initial values, and pastel badges.
- **Expense Categories & Monthly Budgets (`E1:F11`):** 8 expense categories + configurable `Monthly Budget (Rp)` + `Total Monthly Budget`.
- **Income Categories (`H1:H6`):** 4 income categories.
- **Portfolio Tx Types (`H8:H11`):** Placed directly below Income Categories — `Buy / Deposit`, `Sell / Withdraw`.
- **Month Filter (`J1:J15`):** `All Year`, `Jan`–`Dec`.

### FR-2: `Tracker` Sheet (Daily Cashflow Input)
- Retains v1.0 layout for **Expense Tracker (`A3:G500`)**, **Income Tracker (`I3:O500`)**, and **Account Transfers (`Q3:V500`)**.
- Updates Income Category validation (`L5:L500`) to `=Config!$H$3:$H$6`.

### FR-3: `Portfolio` Sheet (Investments, Debt & Net Worth)
- **KPI Banner (`B5:L6`):** `Liquid Balances`, `Portfolio Value`, `Total Debt`, `Unrealized P&L`, and **`Net Worth (Live)`** hero card.
- **Investment Portfolio Summary (`B8:H14`):** Formula-driven `Initial`, `Net Contributed`, `Cost Basis`, `Gain / Loss`, and `Return %`, with an editable sky-tinted `Current Value (Rp)` column (`F10:F13`).
- **Liabilities / Debt Snapshot (`J8:L16`):** Simple manual table (`Debt Name`, `Remaining (Rp)`, `Notes`) + `Total Debt`.
- **Portfolio Transactions (`B19:H500`):** Dedicated log (`Date`, auto `Month`, `Type`, `Asset`, `Account`, `Amount (Rp)`, `Notes`) with dropdowns and pastel badges.
- **Asset Allocation Donut Chart (`J19`):** Visualizes portfolio value across the 4 asset classes.

### FR-4: `Overview` Sheet (Executive Dashboard)
- **Month Filter (`C3`):** Updated validation to `=Config!$J$3:$J$15`.
- **Top Hero KPI (`L5:M6`):** Displays live **`Net Worth (Live)`** (`=Portfolio!J6`).
- **Live Account Balances (`B8:F16`):** `Inflow` includes `Portfolio` `Sell / Withdraw`; `Outflow` includes `Portfolio` `Buy / Deposit`.
- **Budget vs. Actual (`B20:F30`):** Placed right after Account Balances alongside the Expense Donut Chart (`H20`); compares `Budget` (scaled by active months on `All Year`) vs. `Actual` per Expense Category, showing `Remaining` and `Used %` with `< 80%` Green / `80%–100%` Amber / `> 100%` Red conditional formatting.
- **Portfolio Overview Row (`Rows 33–39`, framed by line separators at Rows `31` & `40`):**
  - **Portfolio Assets (`B33:F39`):** `Asset`, `Cost Basis`, `Value (Rp)`, `Gain / Loss`, `Return %`.
  - **Net Worth Breakdown (`H33:J38`):** `Liquid Balances`, `Portfolio Value`, `Total Debt`, `Total Net Worth`.
  - **Portfolio Performance (`L33:M38`):** `Unrealized P&L`, `Return %`, `Total Cost Basis`, `Net Contributed`.
- **Annual Cashflow & Trend (`Rows 42–56`):** `2026 Monthly Cashflow Summary` (`B42:F56`) paired side-by-side with the 2026 Monthly Income vs. Expense Column Chart (`H42`).

---

## 5. Acceptance Criteria (Verified — v1.1)

- [x] `Config` includes `Monthly Budget (Rp)` per Expense Category, `Portfolio Assets & Initial Values`, and `Portfolio Tx Types` with matching pastel badges; all `Tracker` and `Overview` references are updated with zero errors.
- [x] `Portfolio` tab exists with the unified Lexend Bento-card theme, hidden gridlines, 5 KPI cards, Investment Portfolio Summary, Liabilities / Debt Snapshot, Portfolio Transactions log, and Asset Allocation Donut chart.
- [x] Logging `Buy / Deposit` (`BCA → Saham`) on `Portfolio` reduces `BCA` live balance on `Overview` and increases `Saham` Cost Basis on `Portfolio` without affecting Expense totals.
- [x] Entering a manual `Current Value (Rp)` on `Portfolio` updates `Gain / Loss (Rp)`, `Return (%)`, `Portfolio Value`, and `Net Worth` immediately; leaving it blank safely falls back to `Cost Basis`.
- [x] `Overview` displays **Budget vs. Actual** with active-month scaling on `All Year` and Green (`< 80%`), Amber (`80%–100%`), Red (`> 100%`) visual alerts.
- [x] `Overview` displays live **Net Worth** in the hero KPI card (`L6`) plus the **Portfolio Overview** row (`Portfolio Assets` `B33:F39`, `Net Worth Breakdown` `H33:J38`, `Portfolio Performance` `L33:M38`), with crisp section separators, zero chart overlap, and zero formula errors (`#REF!`, `#NAME?`, `#VALUE!`, `#ERROR!`).
- [x] All existing v1.0 data in `Expense Tracker - 2026` is preserved intact.
