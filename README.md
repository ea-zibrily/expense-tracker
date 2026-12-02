# Expense Tracker — 2026 (v2.0)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Netlify Functions](https://img.shields.io/badge/Netlify-Functions%20%2B%20Blobs-00C7B7?logo=netlify&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini-3.8%20Flash-4285F4?logo=google&logoColor=white)
![Telegram Bot](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?logo=telegram&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google%20Sheets-API%20v4-34A853?logo=googlesheets&logoColor=white)

A personal finance system combining a **Google Sheets-first** executive dashboard (`IDR` / `Asia/Jakarta`) with a serverless **Telegram Bot** for frictionless mobile logging, AI natural-language parsing, interactive Preview/Edit/Undo controls, and live financial summaries.

---

## Key Features

### Telegram Bot Companion (v2.0)
- **Hybrid Input (AI + Slash Commands):** Log transactions in casual Indonesian/English (`"nasi goreng telur 15rb gopay"`, `"gajian 15jt masuk bca"`, `"beli saham 1jt dari bca"`) powered by **Gemini 3.8 Flash** (with automatic `gemini-3.5-flash-lite` fallback), or use deterministic zero-latency slash commands (`/exp`, `/inc`, `/tf`, `/inv`).
- **Interactive Preview → Edit → Confirm → Undo:** Every transaction shows an inline preview card before writing to Google Sheets, with 1-tap dynamic pickers for Categories/Accounts/Assets and a 24-hour **Undo** button after saving.
- **Formula-Safe Google Sheets Writer:** Detects the next empty row per side-by-side table and writes disjoint ranges—never touching or breaking `ARRAYFORMULA` `Month` columns.
- **Dynamic `Config` Sync:** Automatically reads live Accounts, 12 Expense Category slots, Income Categories, Portfolio Assets, and active Debts directly from the `Config` tab (cached in Netlify Blobs, refreshable via `/sync`).
- **Instant Live Summaries:** Query `/balance`, `/budget` (with 🟢/🟡/🔴 status alerts), `/networth`, and `/summary` directly from Telegram.
- **Private & Locked Down:** Protected by Telegram webhook secret verification (`X-Telegram-Bot-Api-Secret-Token`), strict `ALLOWED_TELEGRAM_USER_IDS` allowlist, and stateless Gemini calls (`store: false`).

### Google Sheets Ledger & Dashboard (v1.0–v1.1)
- **4 Cohesive Tabs:** `Overview` (100% formula-driven Bento dashboard), `Tracker` (Expense, Income & Account Transfers), `Portfolio` (Investments, Debt Paydown & Net Worth), and `Config` (Master lists & Budgets).
- **Budget vs. Actual:** Configurable monthly category caps with active-month scaling on `All Year` and Green/Amber/Red alerts.
- **Hybrid Investment & Net Worth Tracking:** Automatic Cost Basis from `Portfolio Transactions` paired with manual market value snapshots for live Unrealized P&L and Net Worth (`Liquid + Portfolio − Debt`).

---

## Architecture

```mermaid
flowchart LR
    TG["Telegram Bot\n(Natural Language + Slash Commands)"] <-->|"Webhook +\nInline Buttons"| NF["Netlify Function\n/api/telegram/webhook"]
    NF <-->|"Structured JSON\n(store: false)"| AI["Gemini 3.8 Flash\n(fallback: 3.5 Flash-Lite)"]
    NF <-->|"Drafts, Undo &\nConfig Cache"| BLOBS[("Netlify Blobs\n(Strong Consistency)")]
    NF <-->|"Formula-Safe Read/Write\n(Service Account JWT)"| GS["Google Sheets API v4\nExpense Tracker - 2026"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Language & Runtime** | TypeScript (ESM, Node.js 24) |
| **Serverless Compute** | Netlify Functions (`.mts`, Web `Request`/`Response`) |
| **State & Cache** | Netlify Blobs (`@netlify/blobs`, strong consistency, context-isolated) |
| **AI Parser** | Google Gemini API (`@google/genai` `interactions.create`, `gemini-3.8-flash`) |
| **Chat Platform** | Telegram Bot API (native `fetch`, inline keyboards) |
| **Ledger API** | Google Sheets API v4 (zero-dependency RS256 Service Account JWT) |

---

## Chat Usage Examples

### Natural Language (Indonesian / English / Mixed)
```text
nasi goreng telur 15rb gopay
kopi kenangan 35k bca kemarin
gajian 15jt masuk bca
tf 500rb bca ke gopay
beli saham 1jt dari bca
bayar cc 2jt pakai mandiri
```

### Slash Commands

| Command | Description |
| :--- | :--- |
| `/exp <amount> <category> <account> <item> [\| notes]` | Quick-log an expense (e.g. `/exp 35rb Snack GoPay Kopi Kenangan`) |
| `/inc <amount> <category> <account> <item> [\| notes]` | Quick-log an income (e.g. `/inc 15jt Salary BCA Gaji`) |
| `/tf <amount> <from> <to> [notes]` | Log an account transfer (e.g. `/tf 500rb BCA GoPay Topup`) |
| `/inv <buy\|sell\|paydebt\|adddebt> <amount> <target> <account> [notes]` | Log a portfolio or debt transaction |
| `/balance` | Live account balances & total liquid balance |
| `/budget` | Budget vs. Actual spending with 🟢/🟡/🔴 status indicators |
| `/networth` | Live Net Worth, Investment P&L & active liabilities |
| `/summary` | Executive Overview KPIs (Income, Expense, Savings Rate, Top Expense) |
| `/sync` | Force-refresh Accounts, Categories, Assets & Debts from `Config` |
| `/help` | Show command reference & examples |

---

## Project Structure

```text
expense-tracker/
├── docs/
│   ├── SETUP_GUIDE.md             # End-to-end setup (Telegram, Gemini, GCP, Netlify)
│   ├── BOT_ARCHITECTURE.md        # v2.0 technical architecture & Sheets contract
│   ├── PRD.md                     # Product Requirements Document (v1.0–v2.0)
│   ├── CONCEPT.md                 # System concept & roadmap
│   └── SHEET_SCHEMA.md            # Google Sheets tabs, ranges & formulas
├── netlify/
│   └── functions/
│       └── telegram-webhook.mts   # Main Telegram webhook endpoint
├── src/
│   ├── ai/                        # Gemini 3.8 Flash structured parser & schema
│   ├── bot/                       # Telegram API client, commands, callbacks & formatters
│   ├── sheets/                    # RS256 Sheets API v4 client, config sync, safe writer & summaries
│   ├── store/                     # Context-isolated Netlify Blobs state store
│   └── utils/                     # Auth guards, IDR shorthand parser, WIB date & env helpers
├── scripts/
│   └── set-webhook.ts             # CLI to register, inspect, or pause Telegram webhook
├── tests/
│   └── core.test.ts               # Unit tests (currency, dates, formula-safe writer, commands)
├── netlify.toml
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Quick Start

1. **Install & verify locally:**
   ```powershell
   npm install
   npm run typecheck
   npm test
   Copy-Item .env.example .env
   ```
2. **Configure credentials & deploy to Netlify:**
   Follow the step-by-step instructions in **[docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md)** to set up your Telegram Bot, Gemini API key, Google Cloud Service Account, and Netlify environment variables.
3. **Register the Telegram webhook & slash menu:**
   ```powershell
   npm run webhook:set
   ```

### Useful Scripts

```powershell
npm run typecheck      # Run TypeScript compiler check
npm test               # Run unit test suite (node:test + tsx)
npm run webhook:set    # Register webhook + slash commands & flush pending updates
npm run webhook:info   # Inspect current Telegram webhook status
npm run webhook:delete # Temporarily pause the bot (unregister webhook)
```

---

## Documentation

- **[Setup & Deployment Guide](docs/SETUP_GUIDE.md)**
- **[Bot Architecture & Technical Spec](docs/BOT_ARCHITECTURE.md)**
- **[Product Requirements Document (PRD)](docs/PRD.md)**
- **[Concept & Roadmap](docs/CONCEPT.md)**
- **[Google Sheets Schema & Formula Spec](docs/SHEET_SCHEMA.md)**

---

## Roadmap

- [x] **v1.0** — Core Google Sheets Tracker & Overview Bento Dashboard
- [x] **v1.1** — Monthly Budget Limits, Dedicated `Portfolio` Tab, Debt Paydown & Live Net Worth
- [x] **v2.0** — Telegram Bot Quick-Entry (Gemini 3.8 Flash + Slash Commands), Preview/Edit/Undo & Live Summaries
- [ ] **v2.1** — Receipt / e-wallet screenshot OCR parsing, Portfolio Market Value updates via chat, and scheduled weekly/monthly budget digests
