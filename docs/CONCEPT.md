# Concept & Architecture: Expense Tracker - 2026 (v2.0)

## 1. Core Architecture: Telegram Bot + Google Sheets (`Overview` + `Tracker` + `Portfolio` + `Config`)

**Expense Tracker - 2026** combines a **Google Sheets-first** ledger and executive dashboard (v1.0–v1.1) with a **Telegram Bot** quick-entry & summary companion (v2.0) powered by **Netlify Functions**, **Netlify Blobs**, and **Gemini 3.8 Flash**:

```mermaid
flowchart LR
    Telegram["Telegram Bot (v2.0)\n• Natural Language (Gemini 3.8 Flash)\n• Quick Slash Commands\n• Preview → Confirm / Edit / Undo\n• /balance /budget /networth /summary"]
    Backend["Netlify Functions + Blobs\n• Webhook & User Allowlist\n• Draft & Undo State (Strong)\n• Formula-Safe Sheets Writer"]
    Config["Config Tab\n• Accounts & Initial Balances\n• Expense Categories (12 Slots) & Budgets\n• Income Categories\n• Portfolio Assets & Initial Values\n• Color Legend"]
    Tracker["Tracker Tab\n• Expense Tracker\n• Income Tracker\n• Account Transfers\n(Auto-Month + Color Badges)"]
    Portfolio["Portfolio Tab\n• 5 Net Worth KPI Cards\n• Investment Summary (Auto Cost Basis + Manual Market Value)\n• Liabilities / Debt Paydown\n• Portfolio Transactions (Buy/Sell/Debt)\n• Asset Allocation Donut Chart"]
    Overview["Overview Tab\n• Month Filter (All Year / Jan–Dec)\n• 5 Bento KPI Cards (with Net Worth Hero)\n• Account Balances, Categories & Quick Insights\n• Budget vs. Actual + Expense Donut Chart\n• Portfolio Overview (Assets, Net Worth & Performance)\n• 12-Month Cashflow Summary + Column Chart"]

    Telegram <-->|"Webhook & Inline Buttons"| Backend
    Backend <-->|"Dynamic Lists (Cached)"| Config
    Backend -->|"Formula-Safe Insert & Undo"| Tracker
    Backend -->|"Formula-Safe Insert & Undo"| Portfolio
    Backend <-->|"Live Summary Reads"| Overview

    Config -->|"Dropdowns & Budgets"| Tracker
    Config -->|"Initial Values &\nAsset Lists"| Portfolio
    Config -->|"Initial Balances,\nCategories & Budgets"| Overview
    Tracker -->|"ARRAYFORMULA Month +\nSUMIFS"| Overview
    Portfolio -->|"Deposits/Withdrawals\n& Net Worth"| Overview
    Overview -->|"Total Liquid Balance"| Portfolio
```

### Why This Architecture Works
1. **Strict Separation of Concerns:** Daily spending, income, and wallet transfers live on `Tracker`; investment deposits/withdrawals, market value snapshots, and debt live on `Portfolio`; `Overview` is 100% formula-driven and never risks accidental edits.
2. **Zero Double-Entry for Liquid → Investment Transfers:** Logging a `Buy / Deposit` (e.g., `BCA → Saham`) on `Portfolio` automatically deducts from `BCA`'s live balance on `Overview` and increases `Saham`'s Cost Basis on `Portfolio`—without polluting Expense totals.
3. **Hybrid Investment Tracking (Auto Cost Basis + Manual Market Value):** Because assets like `Saham` and `Emas` fluctuate daily, contributions are tracked automatically while `Current Value (Rp)` is updated manually whenever you check your broker app. Unrealized Gain/Loss (`Rp` and `%`) updates immediately, and Net Worth safely falls back to Cost Basis if a snapshot is left blank.
4. **Dynamic Budget Limits:** Monthly budget caps per Expense Category are configured once in `Config`. When `Filter Month` (`C3`) is set to a single month (`Jan`–`Dec`), `Overview` compares actual spend against `1×` monthly budget; when set to `All Year`, budgets scale automatically by the **number of active months** (`MAX(1, active months)`), with Green (`< 80%`), Amber (`80%–100%`), and Red (`> 100%`) alerts.
5. **Always-On 2026 Annual View:** The **2026 Monthly Cashflow Summary** and full-width **Monthly Income vs. Expense Column Chart** always display the entire year regardless of the active month filter.

---

## 2. Visual Design System (v1.1)

Inspired by modern Notion/dashboard aesthetics and the user's `Money Tracker - Sheet` reference:

- **Typography:** **`Lexend`** across all four tabs (`18pt` dashboard title, `14–15pt` KPI figures, `11pt` card titles, `10pt` body, `9pt` uppercase labels).
- **Canvas & Elevation:** Gridlines hidden on all four tabs over a soft cool-gray canvas (`#F8FAFC`), with pure-white (`#FFFFFF`) elevated cards framed by soft tinted borders and generous `28–32px` gutters.
- **Editable Snapshot Inputs:** Manual market value and debt snapshot cells on `Portfolio` use a subtle sky tint (`#F0F9FF`) to visually distinguish editable inputs from formula-driven cells.
- **Uniform Row Rhythm:** All table data rows are a uniform `28px` height so text and currency values never clip.
- **Pastel Color-Coded Dropdown Badges:** Every Account, Expense Category (via **dynamic slot-based matching** `MATCH` + `INDIRECT` across 12 pre-allocated slots so renames and new categories automatically inherit badges), Income Category, Portfolio Asset, and Portfolio Transaction Type automatically highlights in a distinct pastel badge and is mirrored in `Config`:
  - **Accounts:** `BCA` (Blue) · `Mandiri` (Gold) · `Jago` (Orange) · `GoPay` (Teal) · `ShopeePay` (Coral) · `Cash` (Lavender)
  - **Expense Categories (12 Dynamic Slots — 10 active + 2 spare):** `Food` (Yellow) · `Snack` (Amber) · `Entertainment` (Pink) · `Transportation` (Sky) · `Shopping` (Purple) · `Health` (Emerald) · `Pet` (Peach) · `Utility` (Indigo) · `Tax` (Rose) · `Misc` (Slate) · *Spare 11* (Teal) · *Spare 12* (Lime)
  - **Income Categories:** `Salary` (Emerald) · `Side hustle` (Teal) · `Bonus` (Amber) · `Misc` (Slate)
  - **Portfolio Assets:** `Pasar Uang` (Sky) · `Obligasi` (Indigo) · `Saham` (Emerald) · `Emas` (Gold)
  - **Portfolio Tx Types:** `Buy / Deposit` (Emerald) · `Sell / Withdraw` (Rose) · `Debt Payment` (Sky) · `Add Debt` (Amber)

---

## 3. Daily & Periodic Usage Workflow

1. **One-Time / Periodic Setup (`Config`):** Set starting account balances (`C3:C8`), starting portfolio asset values (`C13:C16`), and monthly expense category budgets (`F3:F10`).
2. **Log Daily Activity (`Tracker`):**
   - **Expenses (`A5:G500`):** Enter `Date`, `Allocation`, pick `Category` & `Account`, enter `Amount (Rp)`.
   - **Incomes (`I5:O500`):** Enter `Date`, `Allocation`, pick `Category` & `Account`, enter `Amount (Rp)`.
   - **Transfers (`Q5:V500`):** Enter `Date`, `From Account`, `To Account`, and `Amount (Rp)` when moving funds between liquid accounts (e.g., `BCA` → `GoPay`).
3. **Log Investments & Update Snapshots (`Portfolio`):**
   - **Portfolio Transactions (`B21:H500`):** Log `Buy / Deposit` or `Sell / Withdraw` with `Asset`, `Account`, and `Amount (Rp)` whenever moving money between a liquid account and an investment (e.g., `BCA` → `Saham`).
   - **Market Value Snapshot (`F10:F13`):** Periodically type the latest total value from your broker apps for `Pasar Uang`, `Obligasi`, `Saham`, and `Emas` to see live Unrealized P&L and Net Worth.
   - **Debt Snapshot (`J10:L15`):** Update remaining balances for any active liabilities (e.g., Credit Card, PayLater, Cicilan).
4. **Review (`Overview`):** Switch `C3` between `All Year` and any month (`Jan`–`Dec`) to inspect KPIs, Net Worth, Live Account Balances, Budget vs. Actual alerts, Category shares, and 2026 trends.

---

## 4. Product Version Roadmap

- **v1.0 (Shipped — Core Tracker & Dashboard):** `Overview`, `Tracker`, and `Config` sheets with separate Expense/Income/Transfer tables, Month filter, Live Account Balances, Donut & Column charts, and Lexend Bento-card styling with pastel badges.
- **v1.1 (Shipped — Budget Limits, Portfolio & Net Worth):**
  - **Monthly Budget Limits:** Configurable monthly budget caps per Expense Category (12 dynamic slots) in `Config`, `Budget vs. Actual` card on `Overview` scaling by active months on `All Year`, with `< 80%` Green / `80%–100%` Amber / `> 100%` Red alerts.
  - **Dedicated `Portfolio` Tab & Net Worth:** Hybrid investment tracking (`Pasar Uang`, `Obligasi`, `Saham`, `Emas`) with dedicated `Portfolio Transactions` auto-linked to liquid accounts, manual market value snapshots for Unrealized P&L, Debt Paydown tracking, Asset Allocation Donut chart, and live **Net Worth** (`Liquid Balances + Portfolio Value − Total Debt`) surfaced on both `Portfolio` and `Overview`.
- **v2.0 (In Progress — Telegram Bot Quick-Entry & Summaries):**
  - **Telegram Bot (Netlify Functions + Netlify Blobs + Gemini 3.8 Flash):** Log Expense, Income, Transfer, and Portfolio/Debt transactions via natural chat (ID/EN) or quick slash commands (`/exp`, `/inc`, `/tf`, `/inv`).
  - **Preview → Confirm / Edit / Cancel → Undo:** Interactive inline buttons backed by Netlify Blobs and formula-safe Google Sheets writes (skipping `ARRAYFORMULA` `Month` columns).
  - **Instant Financial Summaries:** `/balance`, `/budget`, `/networth`, and `/summary` read directly from live `Overview` and `Portfolio` tabs.
  - See [BOT_ARCHITECTURE.md](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/expense-tracker/docs/BOT_ARCHITECTURE.md) for the full technical design.
- **v2.1+ (Future Enhancements):**
  - Receipt & e-wallet screenshot OCR parsing via Gemini multimodal input.
  - Chat-based Portfolio Market Value snapshot updates and scheduled weekly/monthly budget digests.
