# Bot Architecture & Technical Specification: Expense Tracker v2.0

## 1. Overview

**Expense Tracker v2.0** adds a personal **Telegram Bot** on top of the live v1.1 Google Sheets system (`Expense Tracker - 2026`). It enables frictionless mobile logging via **natural language (Gemini AI)** or **quick slash commands**, with an interactive **Preview → Confirm / Edit / Cancel → Undo** workflow and instant financial summaries—without ever risking formula corruption in the spreadsheet.

### Core Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Chat Interface** | Telegram Bot API (Webhook + Inline Keyboards) | Free official API, rich inline buttons for Confirm/Edit/Undo, fast mobile UX |
| **Compute** | Netlify Functions (TypeScript `.mts`, Web `Request`/`Response`) | Serverless, zero-ops, native TypeScript ESM support, easy webhook URL |
| **State & Cache** | Netlify Blobs (`@netlify/blobs`, strong consistency) | Built-in KV for short-lived draft previews, undo records, and `Config` cache |
| **AI Parser** | Google Gemini API (`@google/genai` ≥ `2.29.1`, `interactions.create`, `gemini-3.8-flash`) | Fast bilingual (ID/EN) structured JSON extraction with `store: false` for privacy |
| **Data Store** | Google Sheets API v4 (Service Account auth) | Direct read/write to `Expense Tracker - 2026` (`1b1et1ba53_KPVURtHdsfn3ElnR93g9XHNbPduxaha9s`) |

---

## 2. System Architecture

```mermaid
flowchart TD
    User["Telegram User (Whitelisted)"] -->|"Text / Command / Button Tap"| TG["Telegram Bot API"]
    TG -->|"POST /api/telegram/webhook\n(X-Telegram-Bot-Api-Secret-Token)"| WH["Netlify Function\ntelegram-webhook.mts"]

    WH --> Auth["Security Guard\n• Verify Webhook Secret\n• Check ALLOWED_TELEGRAM_USER_IDS"]
    Auth --> Router{"Update Router"}

    Router -->|"Summary Command\n/balance /budget /networth /summary"| ReadSheets["Sheets Reader\n(Overview & Portfolio)"]
    Router -->|"Quick Command\n/exp /inc /tf /inv"| CmdParser["Deterministic\nCommand Parser"]
    Router -->|"Free-form Text"| AIParser["Gemini 3.8 Flash\nStructured Output Parser"]
    Router -->|"Inline Button Callback\nconfirm / edit / cancel / undo"| CBHandler["Callback Handler"]

    CmdParser --> Draft["Save Draft to\nNetlify Blobs (strong)"]
    AIParser --> Draft
    Draft --> Preview["Send Preview Card\n[Confirm] [Edit] [Cancel]"]

    CBHandler -->|"Confirm"| WriteSheets["Safe Sheets Writer\n(Skip ARRAYFORMULA Month Col)"]
    CBHandler -->|"Undo"| ClearSheets["Sheets batchClear\n(Exact Written Ranges)"]
    CBHandler -->|"Edit"| Draft

    ReadSheets <-->|"Google Sheets API v4"| Sheet["Expense Tracker - 2026\n(Overview / Tracker / Portfolio / Config)"]
    WriteSheets -->|"batchUpdate"| Sheet
    ClearSheets -->|"batchClear"| Sheet
    Blobs[("Netlify Blobs\n• draft:* (15m TTL)\n• saved:* (24h TTL)\n• cache:config (10m TTL)")] <--> Draft
    Blobs <--> CBHandler
```

---

## 3. Repository Structure

```text
expense-tracker/
├── docs/
│   ├── CONCEPT.md                 # System concept & roadmap (v1.0 → v2.0)
│   ├── PRD.md                     # Product Requirements Document (v2.0)
│   ├── SHEET_SCHEMA.md            # Google Sheets cell & formula specification
│   └── BOT_ARCHITECTURE.md        # This technical specification
├── netlify/
│   └── functions/
│       └── telegram-webhook.mts   # Main Telegram webhook handler (/api/telegram/webhook)
├── src/
│   ├── ai/
│   │   ├── parser.ts              # Gemini interactions.create structured transaction parser
│   │   └── schema.ts              # JSON schema & TypeScript types for parsed transactions
│   ├── bot/
│   │   ├── commands.ts            # Slash command parsers (/exp, /inc, /tf, /inv, /balance, etc.)
│   │   ├── callbacks.ts           # Inline button handlers (confirm, edit, cancel, undo)
│   │   ├── formatter.ts           # Telegram HTML message & inline keyboard builders
│   │   └── telegram.ts            # Lightweight typed Telegram Bot API fetch client
│   ├── sheets/
│   │   ├── client.ts              # Google Sheets API v4 Service Account JWT auth & client
│   │   ├── config.ts              # Dynamic Config tab reader + Blobs cache
│   │   ├── writer.ts              # Formula-safe row insertion & undo batchClear
│   │   └── summaries.ts           # Overview & Portfolio dashboard summary readers
│   ├── store/
│   │   └── blobs.ts               # Context-isolated Netlify Blobs store (drafts, undo, cache)
│   └── utils/
│       ├── auth.ts                # Webhook secret & Telegram user allowlist checks
│       ├── currency.ts            # IDR formatting & shorthand parser (35rb, 1.5jt, 50k)
│       └── date.ts                # Asia/Jakarta (WIB) yyyy-mm-dd helpers
├── scripts/
│   └── set-webhook.ts             # CLI helper to register/inspect Telegram webhook
├── netlify.toml                   # Netlify Functions bundler & dev configuration
├── package.json
├── tsconfig.json
└── .env.example
```

---

## 4. Security & Runtime Constraints

1. **Webhook Verification:** Every `POST /api/telegram/webhook` request must match the `X-Telegram-Bot-Api-Secret-Token` header against `TELEGRAM_WEBHOOK_SECRET`. Mismatches return `401 Unauthorized`.
2. **User Allowlist:** Only Telegram `from.id` values listed in `ALLOWED_TELEGRAM_USER_IDS` (comma-separated) can interact with the bot. Unauthorized messages receive a polite denial (or are ignored) and never touch Sheets or Gemini.
3. **Privacy-First AI Calls:** Gemini calls set `store: false` so personal financial chat messages are not retained server-side.
4. **Netlify ~4 KB Environment Variable Limit:**
   - Netlify Functions run on AWS Lambda, which enforces a ~4 KB combined cap across all environment variables.
   - **Never** paste the full Google Service Account JSON file into an env var.
   - Store only the two minimal credentials: `GOOGLE_SERVICE_ACCOUNT_EMAIL` (~70 bytes) and `GOOGLE_PRIVATE_KEY` (~1.7 KB, single-line `\n`-escaped PEM). Combined with Telegram and Gemini keys, total env size stays around ~2.2 KB (well under the 4 KB limit).
   - Access env vars via `Netlify.env.get(...)` (with `process.env` fallback for local CLI scripts).
5. **Context-Isolated Blobs:** Open Netlify Blobs with a context-aware store name (`bot-state-prod` for production, `bot-state-preview` for deploy previews/local dev) and `consistency: "strong"` so draft confirmation immediately after creation never hits stale edge reads.

---

## 5. Google Sheets Integration Contract (Formula-Safe)

To preserve 100% compatibility with v1.1 formulas in [SHEET_SCHEMA.md](file:///c:/Users/INV-IT-LAP-039/Documents/Personal/Code/expense-tracker/docs/SHEET_SCHEMA.md):

### 5.1 Dynamic `Config` Sync
Master dropdown values are **never hardcoded** in the bot. They are fetched from `Config` via a single `spreadsheets.values.batchGet` call and cached in Netlify Blobs for 10 minutes (or refreshed immediately with `/sync`):

| List | Range | Notes |
| :--- | :--- | :--- |
| **Accounts** | `Config!A3:A8` | e.g., `BCA`, `Mandiri`, `Jago`, `GoPay`, `ShopeePay`, `Cash` |
| **Expense Categories** | `Config!E3:E14` | 12 dynamic slots; empty spare slots are filtered out |
| **Income Categories** | `Config!H3:H6` | `Salary`, `Side hustle`, `Bonus`, `Misc` |
| **Portfolio Assets** | `Config!A13:A16` | `Pasar Uang`, `Obligasi`, `Saham`, `Emas` |
| **Portfolio Tx Types** | `Config!H10:H13` | `Buy / Deposit`, `Sell / Withdraw`, `Debt Payment`, `Add Debt` |
| **Portfolio Targets** | `Config!L3:L12` | Auto-combined Assets (`L3:L6`) + active Debt names (`L7:L12`); empty rows filtered out |

### 5.2 Formula-Safe Row Insertion
Because `Tracker` hosts three side-by-side tables and all four transaction tables have **`ARRAYFORMULA` in their `Month` column**, the writer **never** uses `spreadsheets.values.append` and **never** writes to the `Month` column.

Instead, for each write:
1. Read the table's `Date` column to locate the first empty row index `r` (within data bounds).
2. Execute a single `spreadsheets.values.batchUpdate` (`valueInputOption: "USER_ENTERED"`) with **two disjoint ranges** that skip the `Month` column:

| Transaction Type | Sheet | Date Scan Range | Range 1 (`Date`) | Skipped (`Month` Formula) | Range 2 (Data Columns) |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Expense** | `Tracker` | `Tracker!A5:A500` | `Tracker!A{r}` | `B{r}` | `Tracker!C{r}:G{r}` → `[Allocation, Category, Account, Amount, Notes]` |
| **Income** | `Tracker` | `Tracker!I5:I500` | `Tracker!I{r}` | `J{r}` | `Tracker!K{r}:O{r}` → `[Allocation, Category, Account, Amount, Notes]` |
| **Transfer** | `Tracker` | `Tracker!Q5:Q500` | `Tracker!Q{r}` | `R{r}` | `Tracker!S{r}:V{r}` → `[FromAccount, ToAccount, Amount, Notes]` |
| **Portfolio / Debt** | `Portfolio` | `Portfolio!B21:B500` | `Portfolio!B{r}` | `C{r}` | `Portfolio!D{r}:H{r}` → `[Type, AssetOrTarget, Account, Amount, Notes]` |

### 5.3 Safe Undo (`batchClear`)
When a transaction is confirmed and saved, the bot stores `{ sheet, ranges: [range1, range2], summary, expiresAt }` under `saved:{userId}:{saveId}` in Netlify Blobs (24h expiration) and attaches an `[↩️ Undo]` button. Clicking Undo executes `spreadsheets.values.batchClear` on `[range1, range2]`, cleanly removing the entry while leaving the `Month` `ARRAYFORMULA` intact.

### 5.4 Dashboard Summary Readers
All summary commands use `spreadsheets.values.batchGet` with `valueRenderOption: "UNFORMATTED_VALUE"` (for accurate numeric formatting & thresholds):

| Command | Ranges Read | Output |
| :--- | :--- | :--- |
| `/balance` | `Overview!B10:F16` | Live balance per account + Total Liquid Balance |
| `/budget` | `Overview!C3`, `Overview!B26:F38` | Active filter month + per-category Budget, Actual, Remaining, Used % with 🟢 (`<80%`), 🟡 (`80–100%`), 🔴 (`>100%`) indicators |
| `/networth` | `Portfolio!B6`, `D6`, `F6`, `G6`, `J6`, `Portfolio!B10:H14`, `Portfolio!J10:M16` | Net Worth hero figure, Liquid vs. Portfolio vs. Debt breakdown, Asset P&L, and active Debts |
| `/summary` | `Overview!C3`, `Overview!B6:M6`, `Overview!L17:M18` | Income, Expense, Net Cashflow, Savings Rate, Net Worth, Top Expense, and Avg Monthly Expense |

---

## 6. Input Modes & UX Flow

### 6.1 Natural Language Input (Gemini 3.8 Flash)
Any non-command message is sent to `ai.interactions.create` (`model: "gemini-3.8-flash"`, `store: false`) with:
- System instruction containing today's date in `Asia/Jakarta` (WIB) and the live valid lists from `Config` (Accounts, Expense Categories, Income Categories, Portfolio Assets/Debts, Tx Types).
- `response_format` enforcing a strict JSON schema:
  - `kind`: `"expense" | "income" | "transfer" | "portfolio" | "clarification"`
  - Normalized fields matching exact `Config` labels (e.g., `"kopi kenangan 35rb gopay"` → `kind: "expense"`, `allocation: "Kopi Kenangan"`, `category: "Snack"`, `account: "GoPay"`, `amount: 35000`, `date: "2026-12-01"`).
  - If required info is missing (e.g., no amount or ambiguous account), `kind: "clarification"` returns a concise follow-up question.

### 6.2 Quick Slash Commands (Deterministic)
For ultra-fast zero-AI-latency entry:
- `/exp <amount> <category> <account> <allocation> [| notes]` — e.g. `/exp 35rb Snack GoPay Kopi Kenangan`
- `/inc <amount> <category> <account> <allocation> [| notes]` — e.g. `/inc 15jt Salary BCA Gaji Desember`
- `/tf <amount> <from> <to> [notes]` — e.g. `/tf 500rb BCA GoPay Topup bulanan`
- `/inv <buy|sell|paydebt|adddebt> <amount> <target> <account> [notes]` — e.g. `/inv buy 1jt Saham BCA BBCA`
- `/balance` · `/budget` · `/networth` · `/summary` · `/sync` · `/help`

*Amount shorthand supported everywhere:* `35rb` / `35k` → `35000`, `1.5jt` / `1,5jt` → `1500000`, `250.000` → `250000`.

### 6.3 Preview → Confirm / Edit / Cancel → Undo Lifecycle
1. **Preview Card:** Bot sends a formatted preview card with inline buttons:
   - `✅ Confirm` (`cb:confirm:<draftId>`)
   - `✏️ Edit` (`cb:edit:<draftId>`)
   - `❌ Cancel` (`cb:cancel:<draftId>`)
2. **Edit Flow:** Tapping `✏️ Edit` replaces the keyboard with field pickers (`Category`, `Account`, `Amount`, `Date`, `Allocation`, `⬅️ Back`):
   - Categorical fields (`Category`, `Account`, `Target`, `Tx Type`) display dynamic inline buttons from `Config` (1-tap change, immediately re-renders the preview card).
   - Free-text fields (`Amount`, `Date`, `Allocation`, `Notes`) mark `awaitingEdit` on the user's active draft in Blobs; the user's next message updates that field and re-renders the preview card.
3. **Confirm & Post-Save Undo:** Tapping `✅ Confirm` writes the row to Google Sheets, deletes the draft blob, saves an undo record, and updates the Telegram message to `✅ Saved to Tracker (Row 42)` with an `[↩️ Undo]` button (`cb:undo:<saveId>`).

---

## 7. Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from `@BotFather` |
| `TELEGRAM_WEBHOOK_SECRET` | Yes | Random secret string sent in `X-Telegram-Bot-Api-Secret-Token` |
| `ALLOWED_TELEGRAM_USER_IDS` | Yes | Comma-separated Telegram numeric user IDs allowed to use the bot |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key for `gemini-3.8-flash` |
| `GOOGLE_SPREADSHEET_ID` | Yes | Target Sheet ID (`1b1et1ba53_KPVURtHdsfn3ElnR93g9XHNbPduxaha9s`) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Yes | GCP Service Account email (shared as Editor on the sheet) |
| `GOOGLE_PRIVATE_KEY` | Yes | Service Account PEM private key (newlines escaped as `\n`) |
| `DEFAULT_ACCOUNT` | No | Optional fallback account if omitted in casual text (e.g., `BCA`) |
