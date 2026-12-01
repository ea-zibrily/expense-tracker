# Google Sheets Schema & Formula Specification: Expense Tracker - 2026 (v1.1)

- **Spreadsheet Title:** `Expense Tracker - 2026`
- **Spreadsheet ID:** `1b1et1ba53_KPVURtHdsfn3ElnR93g9XHNbPduxaha9s`
- **Drive Folder:** [Expense Tracker](https://drive.google.com/drive/folders/1vVY2FShHwnIcbKA54JsgfpOrVAT2dk_3)
- **Font & Gridlines:** `Lexend` across all 4 tabs; `hideGridlines = true` on all tabs
- **Currency Format:** `"Rp"#,##0;-"Rp"#,##0;"Rp"0`
- **Percent Format:** `0.0%`
- **Date Format:** `yyyy-mm-dd`
- **Locale / Timezone:** `en_US` formula syntax, `Asia/Jakarta` (WIB)

---

## 1. Tab Inventory

| Order | Tab Name | Sheet ID | Role |
| :---: | :--- | :---: | :--- |
| 1 | `Overview` | `0` | Bento dashboard: Month filter, 5 KPI cards (with Net Worth hero), Account Balances, Expense/Income by Category, Quick Insights, 12-Month Summary, Budget vs. Actual, Net Worth & Portfolio Summary, Donut & Column charts |
| 2 | `Tracker` | `839044853` | Daily cashflow input: separate **Expense**, **Income**, and **Account Transfers** tables with auto-`Month` formulas, dropdowns, and pastel color badges |
| 3 | `Portfolio` | `1131880756` | Wealth & investment hub: 5 Net Worth KPI cards, Investment Summary (auto Cost Basis + manual Market Value snapshot), Liabilities / Debt snapshot, **Portfolio Transactions** log, and Asset Allocation Donut chart |
| 4 | `Config` | `1052510182` | Master lists for Accounts (+ Initial Balances), Expense Categories (+ Monthly Budgets), Income Categories, Month Filter options, Portfolio Assets (+ Initial Values), Portfolio Tx Types, and visual color legend |

---

## 2. `Config` Tab Layout (v1.1)

| Range | Contents | Styling |
| :--- | :--- | :--- |
| `A1:C9` | **Accounts & Initial Balances (2026):** `BCA`, `Mandiri`, `Jago`, `GoPay`, `ShopeePay`, `Cash` + `Total Initial Balance` (`=SUM(C3:C8)`) | Dark slate `#0F172A` header, pastel badges on `A3:A8` |
| `A11:C17` | **Portfolio Assets & Initial Values (2026):** `A13:A16` (`Pasar Uang`, `Obligasi`, `Saham`, `Emas`), `B13:B16` (`Money Market`, `Bonds`, `Stocks`, `Gold`), `C13:C16` (`Initial Value (Rp)`), Row 17 `Total Initial Portfolio` (`=SUM(C13:C16)`) | Soft indigo `#EEF2FF` header, pastel badges on `A13:A16` (`Sky`, `Indigo`, `Emerald`, `Gold`), sky-tinted `#F0F9FF` editable cells on `C13:C16` |
| `E1:F15` | **Expense Categories & Monthly Budgets (12 Dynamic Slots):** `E3:E14` (`Food`, `Snack`, `Entertainment`, `Transportation`, `Shopping`, `Health`, `Pet`, `Utility`, `Tax`, `Misc`, + 2 blank spare slots), `F3:F14` (`Monthly Budget (Rp)`), Row 15 `Total Monthly Budget` (`=SUM(F3:F14)`) | Soft rose `#FFF1F2` header, 12-color pastel palette on `E3:E14`, sky-tinted editable cells `#F0F9FF` on `F3:F14` |
| `H1:H6` | **Income Categories:** `Salary`, `Side hustle`, `Bonus`, `Misc` | Soft emerald `#ECFDF5` header, pastel badges on `H3:H6` |
| `H8:H13` | **Portfolio Tx Types:** `Buy / Deposit`, `Sell / Withdraw`, `Debt Payment`, `Add Debt` | Soft sky `#F0F9FF` header, emerald/rose/sky/amber badges on `H10:H13` |
| `J1:J15` | **Month Filter:** `All Year`, `Jan`, `Feb`, `Mar`, `Apr`, `May`, `Jun`, `Jul`, `Aug`, `Sep`, `Oct`, `Nov`, `Dec` | Soft amber `#FEF3C7` header |
| `L1:L12` | **Portfolio Targets (Auto Helper):** `L3:L6` (`=A13..A16`), `L7:L12` (`=Portfolio!J10..J15`) — feeds `Portfolio` `Asset / Target` dropdown | Soft slate `#F1F5F9` header |

---

## 3. `Tracker` Tab Layout (v1.1)

Three elevated white cards separated by `32px` gutters (`H` and `P`), frozen header rows `1–4`, uniform `28px` data rows:

### 3.1 Expense Tracker (`A3:G500`)
- `A3:G3`: Banner — **EXPENSE TRACKER** (soft rose `#FFF1F2` / `#9F1239`)
- `A4:G4`: `Date` | `Month` | `Allocation` | `Category` | `Account` | `Amount (Rp)` | `Notes`
- `B5`: `=ARRAYFORMULA(IF(A5:A500="","",TEXT(A5:A500,"mmm")))`
- Dropdowns + Dynamic Slot Badges: `D5:D500` → `=Config!$E$3:$E$14` (12 dynamic slot-based `MATCH` + `INDIRECT` rules), `E5:E500` → `=Config!$A$3:$A$8`

### 3.2 Income Tracker (`I3:O500`)
- `I3:O3`: Banner — **INCOME TRACKER** (soft emerald `#ECFDF5` / `#065F46`)
- `I4:O4`: `Date` | `Month` | `Allocation` | `Category` | `Account` | `Amount (Rp)` | `Notes`
- `J5`: `=ARRAYFORMULA(IF(I5:I500="","",TEXT(I5:I500,"mmm")))`
- Dropdowns + Color Badges: `L5:L500` → `=Config!$H$3:$H$6` *(updated in v1.1)*, `M5:M500` → `=Config!$A$3:$A$8`

### 3.3 Account Transfers (`Q3:V500`)
- `Q3:V3`: Banner — **ACCOUNT TRANSFERS** (soft sky `#F0F9FF` / `#0369A1`)
- `Q4:V4`: `Date` | `Month` | `From Account` | `To Account` | `Amount (Rp)` | `Notes`
- `R5`: `=ARRAYFORMULA(IF(Q5:Q500="","",TEXT(Q5:Q500,"mmm")))`
- Dropdowns + Color Badges: `S5:T500` → `=Config!$A$3:$A$8`

---

## 4. `Portfolio` Tab Layout & Formulas (New in v1.1)

Spacious Bento grid across `B..L` (`A` & `M` = `28px` margins; `I` = `28px` vertical card gutter; all data rows uniform `28px` height):

### 4.1 Header (`B2:L3`)
- `B2:L2`: **Portfolio & Net Worth — 2026** (`Lexend 18pt Bold`)
- `B3:L3`: *Track investment deposits/withdrawals, periodic market value snapshots, and liabilities.* (`Lexend 9pt` muted slate `#64748B`)

### 4.2 5 Bento KPI Cards (`B5:L6`)
| KPI | Label | Value | Formula |
| :--- | :---: | :---: | :--- |
| **Liquid Balances** | `B5:C5` | `B6:C6` | `=Overview!F16` |
| **Portfolio Value** | `D5:E5` | `D6:E6` | `=F14` |
| **Total Debt** | `F5` | `F6` | `=K16` |
| **Unrealized P&L** | `G5:H5` | `G6:H6` | `=G14` *(green `>= 0`, red `< 0`)* |
| **Net Worth (Live)** | `J5:L5` | `J6:L6` | `=B6+D6-F6` *(dark slate `#0F172A` hero card)* |

### 4.3 Investment Portfolio Summary (`B8:H14`) & Liabilities / Debt (`J8:L16`)
- **Investment Portfolio Summary (`B8:H14`):**
  - `B8:H8`: Banner — **INVESTMENT PORTFOLIO** (soft indigo `#EEF2FF` / `#3730A3`)
  - `B9:H9`: `Asset` | `Initial (Rp)` | `Net Contributed (Rp)` | `Cost Basis (Rp)` | `Current Value (Rp)` | `Gain / Loss (Rp)` | `Return (%)`
  - `B10:B13`: `=Config!A13` .. `=Config!A16` (`Pasar Uang`, `Obligasi`, `Saham`, `Emas` with pastel badges)
  - `C10:C13`: `=Config!C13` .. `=Config!C16`
  - `D10` (Net Contributed): `=SUMIFS($G$21:$G$500,$E$21:$E$500,$B10,$D$21:$D$500,"Buy / Deposit")-SUMIFS($G$21:$G$500,$E$21:$E$500,$B10,$D$21:$D$500,"Sell / Withdraw")`
  - `E10` (Cost Basis): `=C10+D10`
  - `F10:F13` (Current Value): Manual snapshot input (sky-tinted `#F0F9FF` editable cells)
  - `G10` (Gain / Loss): `=IF(F10="",0,F10-E10)` *(conditional green `>= 0`, red `< 0`)*
  - `H10` (Return %): `=IF(OR(F10="",E10=0),0,G10/E10)` *(conditional green `>= 0`, red `< 0`)*
  - `Row 14` (`Total Portfolio`):
    - `C14`: `=SUM(C10:C13)` | `D14`: `=SUM(D10:D13)` | `E14`: `=SUM(E10:E13)`
    - `F14` (Effective Portfolio Value): `=ARRAYFORMULA(SUM(IF(F10:F13="",E10:E13,F10:F13)))` *(uses `Current Value` when entered, falls back to `Cost Basis` if blank)*
    - `G14`: `=SUM(G10:G13)` | `H14`: `=IFERROR(G14/E14,0)`
- **Liabilities / Debt (`J8:M16`):**
  - `J8:M8`: Banner — **LIABILITIES / DEBT** (soft rose `#FFF1F2` / `#9F1239`)
  - `J9:M9`: `Debt Name` | `Initial (Rp)` | `Paid (Rp)` | `Remaining (Rp)`
  - `J10:K15`: 6 editable debt rows (`K10:K15` sky-tinted editable `Initial (Rp)`)
  - `L10` (`Paid`): `=IF(J10="","",SUMIFS($G$21:$G$500,$E$21:$E$500,$J10,$D$21:$D$500,"Debt Payment"))`
  - `M10` (`Remaining`): `=IF(J10="","",K10+SUMIFS($G$21:$G$500,$E$21:$E$500,$J10,$D$21:$D$500,"Add Debt")-L10)`
  - `Row 16`: `Total Debt` | `=SUM(K10:K15)` | `=SUM(L10:L15)` | `=SUM(M10:M15)` (`M16` links to KPI `F6` and `Overview!I45`)

### 4.4 Portfolio Transactions (`B19:H500`) & Asset Allocation Chart (`J19`)
- **Portfolio Transactions (`B19:H500`):**
  - `B19:H19`: Banner — **PORTFOLIO TRANSACTIONS** (soft sky `#F0F9FF` / `#0369A1`)
  - `B20:H20`: `Date` | `Month` | `Type` | `Asset / Target` | `Account` | `Amount (Rp)` | `Notes`
  - `C21`: `=ARRAYFORMULA(IF(B21:B500="","",TEXT(B21:B500,"mmm")))`
  - Dropdowns + Color Badges:
    - `D21:D500` (`Type`) → `=Config!$H$10:$H$13` (`Buy / Deposit`, `Sell / Withdraw`, `Debt Payment`, `Add Debt`)
    - `E21:E500` (`Asset / Target`) → `=Config!$L$3:$L$12` (Assets + active Debt names)
    - `F21:F500` (`Account`) → `=Config!$A$3:$A$8`
- **Asset Allocation Donut Chart (`J19`):**
  - `pieChart` (`pieHole: 0.55`, `Lexend` font, source `Overview!B42:B46` & `Overview!D42:D46`) visualizing holdings across `Pasar Uang`, `Obligasi`, `Saham`, `Emas`.

---

## 5. `Overview` Tab Layout & Formulas (v1.1)

Spacious grid across `B..M` (`A` & `N` = `28px` margins; `G` & `K` = `28px` card gutters; all data rows uniform `28px` height):

### 5.1 Header & Month Filter (`B2:M3`)
- `B2:M2`: **Expense Tracker — 2026 Overview** (`Lexend 18pt Bold`)
- `B3`: `Filter Month` | `C3`: Amber dropdown pill (`=Config!$J$3:$J$15`, default `All Year`)

### 5.2 5 Bento KPI Cards (`B5:M6`)
| KPI | Label | Value | Formula |
| :--- | :---: | :---: | :--- |
| **Total Income** | `B5:C5` | `B6:C6` | `=IF($C$3="All Year",SUM(Tracker!$N$5:$N$500),SUMIFS(Tracker!$N$5:$N$500,Tracker!$J$5:$J$500,$C$3))` |
| **Total Expense** | `D5:E5` | `D6:E6` | `=IF($C$3="All Year",SUM(Tracker!$F$5:$F$500),SUMIFS(Tracker!$F$5:$F$500,Tracker!$B$5:$B$500,$C$3))` |
| **Savings Rate** | `F5` | `F6` | `=IFERROR(H6/B6,0)` |
| **Net Cashflow** | `H5:J5` | `H6:J6` | `=B6-D6` *(green `>= 0`, red `< 0`)* |
| **Net Worth (Live)** | `L5:M5` | `L6:M6` | `=Portfolio!J6` *(dark slate `#0F172A` hero card — upgraded in v1.1)* |

### 5.3 Middle Bento Row (`Rows 8–18`)
- **Account Balances (Live) (`B8:F16`):**
  - Columns: `Account` (`B`), `Initial` (`C`), `Inflow` (`D`), `Outflow` (`E`), `Balance` (`F`)
  - `D10` (Inflow): `=SUMIFS(Tracker!$N$5:$N$500,Tracker!$M$5:$M$500,$B10)+SUMIFS(Tracker!$U$5:$U$500,Tracker!$T$5:$T$500,$B10)+SUMIFS(Portfolio!$G$21:$G$500,Portfolio!$F$21:$F$500,$B10,Portfolio!$D$21:$D$500,"Sell / Withdraw")`
  - `E10` (Outflow): `=SUMIFS(Tracker!$F$5:$F$500,Tracker!$E$5:$E$500,$B10)+SUMIFS(Tracker!$U$5:$U$500,Tracker!$S$5:$S$500,$B10)+SUMIFS(Portfolio!$G$21:$G$500,Portfolio!$F$21:$F$500,$B10,Portfolio!$D$21:$D$500,"Buy / Deposit")+SUMIFS(Portfolio!$G$21:$G$500,Portfolio!$F$21:$F$500,$B10,Portfolio!$D$21:$D$500,"Debt Payment")`
  - `F10` (Balance): `=C10+D10-E10` | Row 16: `Total` (`F16` links to `Portfolio!B6` and `Overview!I43`)
- **Expense by Category (`H8:J22`, 12 Dynamic Slots):**
  - `H10:H21`: `=IF(Config!E3="","",Config!E3)` .. `=IF(Config!E14="","",Config!E14)` (dynamic slot-based pastel badges)
  - `I10`: `=IF($H10="","",IF($C$3="All Year",SUMIFS(Tracker!$F$5:$F$500,Tracker!$D$5:$D$500,$H10),SUMIFS(Tracker!$F$5:$F$500,Tracker!$D$5:$D$500,$H10,Tracker!$B$5:$B$500,$C$3)))`
  - `J10`: `=IF($H10="","",IFERROR(I10/$I$22,0))` | Row 22: `Total Expense`
- **Income by Category (`L8:M14`):**
  - `L10:L13`: `=Config!H3` .. `=Config!H6`
  - `M10`: `=IF($C$3="All Year",SUMIFS(Tracker!$N$5:$N$500,Tracker!$L$5:$L$500,$L10),SUMIFS(Tracker!$N$5:$N$500,Tracker!$L$5:$L$500,$L10,Tracker!$J$5:$J$500,$C$3))` | Row 14: `Total Income`
- **Quick Insights (`L16:M18`):**
  - `L17:L18` (`TOP EXPENSE`): `=IF(I22=0,"—",INDEX(H10:H21,MATCH(MAX(I10:I21),I10:I21,0)))`
  - `M17:M18` (`AVG MONTHLY`): `=IFERROR(AVERAGEIF(D52:D63,">0"),0)`

### 5.4 Budget vs. Actual & Donut Row (`Rows 24–38`)
- **Budget vs. Actual (`B24:F38`, 12 Dynamic Slots):** Placed directly after `Account Balances (Live)` & `Expense by Category`.
  - `B24:F24`: Banner — **BUDGET VS. ACTUAL** (soft amber `#FEF3C7` / `#92400E`)
  - `B25:F25`: `Category` | `Budget (Rp)` | `Actual (Rp)` | `Remaining (Rp)` | `Used %`
  - `B26:B37`: `=IF(Config!E3="","",Config!E3)` .. `=IF(Config!E14="","",Config!E14)` (dynamic slot-based pastel badges)
  - `C26` (Budget): `=IF($B26="","",IF($C$3="All Year",Config!F3*MAX(1,COUNTIF($D$52:$D$63,">0")),Config!F3))`
  - `D26` (Actual): `=IF($B26="","",I10)` *(synced with Expense by Category)*
  - `E26` (Remaining): `=IF($B26="","",C26-D26)` *(red highlight when `< 0`)*
  - `F26` (Used %): `=IF($B26="","",IF(C26=0,0,D26/C26))` *(Green `< 80%`, Amber `80%–100%`, Red `> 100%`)*
  - `Row 38` (`Total Budget`): `=SUM(C26:C37)`, `=SUM(D26:D37)`, `=C38-D38`, `=IF(C38=0,0,D38/C38)`.
- **Donut Chart (`H24`, `683×420px`):** *Expense Breakdown by Category* (`pieChart`, `pieHole: 0.55`, source `Overview!H9:I21`, `Lexend` font).
- **Horizontal Line Separator (`Row 39`, `B39:M39`):** Medium slate divider separating Cashflow/Budget from Portfolio Overview.

### 5.5 Portfolio Overview Row (`Rows 41–47`)
- **Portfolio Assets (`B41:F47`):** `Asset` | `Cost Basis` | `Value (Rp)` | `Gain / Loss` | `Return %` + `Total Portfolio`.
- **Net Worth Breakdown (`H41:J46`):** `Liquid Balances` (`=F16`), `Portfolio Value` (`=Portfolio!F14`), `Total Debt` (`=-Portfolio!M16`), and bold **Total Net Worth** (`=Portfolio!J6`).
- **Portfolio Performance (`L41:M46`):** `Unrealized P&L`, `Return %` (green/red conditional), `Total Cost Basis`, `Net Contributed`.
- **Horizontal Line Separator (`Row 48`, `B48:M48`):** Medium slate divider separating Portfolio Overview from 2026 Annual Cashflow & Trend.

### 5.6 2026 Annual Cashflow & Column Chart (`Rows 50–64`)
- **2026 Monthly Cashflow Summary (`B50:F64`):** `Jan`–`Dec` (`B52:B63`) with `Income`, `Expense`, `Net Cashflow` (conditional green/red), `Savings %`, and `Total 2026` (`Row 64`).
- **Column Chart (`H50`, `683×420px`):** *2026 Monthly Income vs. Expense* (`COLUMN`, emerald `#10B981` vs rose `#F43F5E`, source `Overview!B51:D63`, `Lexend` font).
