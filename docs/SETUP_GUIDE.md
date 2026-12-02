# Setup & Deployment Guide — Expense Tracker v2.0 (Telegram Bot)

This guide walks through the complete end-to-end setup for **Expense Tracker v2.0**: **Telegram Bot**, **Gemini API**, **Google Cloud (Sheets API v4)**, and **Netlify Functions + Blobs**.

---

## 1. Local Prerequisites

- **Node.js 24+** (`node -v`) and **npm**
- A GitHub repository connected to [Netlify](https://app.netlify.com/)
- The live v1.1 Google Sheet (`Expense Tracker - 2026`)

Clone the repo, install dependencies, and create your local `.env` file (keep `.env.example` intact in Git):

```powershell
npm install
npm run typecheck
npm test
Copy-Item .env.example .env
```

---

## 2. Telegram Bot Setup

### 2.1 Create the Bot (`@BotFather`)
1. Open Telegram and search for **`@BotFather`** (verified account).
2. Send `/newbot`.
3. Enter a display name (e.g., `My Expense Tracker 2026`) and a username ending in `bot` (e.g., `yourname_expense_2026_bot`).
4. Copy the **HTTP API token** → set as **`TELEGRAM_BOT_TOKEN`**.

### 2.2 Get Your Numeric Telegram User ID
1. Search for **`@userinfobot`** (or `@RawDataBot`) in Telegram and tap **Start**.
2. Copy your numeric **`Id`** (e.g., `987654321`) → set as **`ALLOWED_TELEGRAM_USER_IDS`**.
   - Multiple users can be comma-separated: `987654321,112233445`.

### 2.3 Generate a Webhook Secret Token
Generate a random 48-character hex secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

Copy the output → set as **`TELEGRAM_WEBHOOK_SECRET`**.

---

## 3. Gemini API Setup (Google AI Studio)

1. Open [Google AI Studio — API Keys](https://aistudio.google.com/apikey).
2. Click **Create API key** (or copy an existing key from the **API key** column).
   - *Note:* Starting May 2026, Google AI Studio creates **Authorization (auth) keys** prefixed with **`AQ.`** (`AQ.Ab...`). Both `AQ.` auth keys and restricted `AIza` keys are supported.
3. Copy the key → set as **`GEMINI_API_KEY`**.

> [!TIP]
> The bot uses `gemini-3.8-flash` (with an 8-second timeout and automatic fallback to `gemini-3.5-flash-lite` on transient `503`/`429` load) and explicitly targets `https://generativelanguage.googleapis.com` so Netlify AI Gateway's auto-injected `GOOGLE_GEMINI_BASE_URL` never collides with your personal API key.

---

## 4. Google Cloud & Google Sheets Service Account

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create (or select) a project (e.g., `expense-tracker-bot`).
2. **Enable Google Sheets API:**
   - Go to **APIs & Services → Library**, search **Google Sheets API**, and click **Enable**.
3. **Create a Service Account:**
   - Go to **IAM & Admin → Service Accounts → + Create Service Account**.
   - Name it `expense-tracker-bot` → click **Create and Continue** → skip optional project roles → click **Done**.
4. **Generate a JSON Key:**
   - Open the new service account → **Keys** tab → **Add Key → Create new key → JSON** → download the `.json` file.
5. **Extract ONLY two fields** *(do NOT upload the full JSON into Netlify env vars — AWS Lambda has a ~4 KB combined env var limit)*:
   - `client_email` → **`GOOGLE_SERVICE_ACCOUNT_EMAIL`**
   - `private_key` → **`GOOGLE_PRIVATE_KEY`** *(keep the `\n` escapes intact; in `.env` wrap in double quotes, in Netlify UI paste without surrounding quotes)*
   - Store the downloaded `.json` file safely outside the repo or delete it once copied. Never commit it to Git.
6. **Share your Google Sheet with the Service Account:**
   - Open your `Expense Tracker - 2026` spreadsheet → click **Share**.
   - Paste `GOOGLE_SERVICE_ACCOUNT_EMAIL`, set role to **Editor**, uncheck "Notify people", and click **Share**.
   - Copy the Spreadsheet ID from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`) → set as **`GOOGLE_SPREADSHEET_ID`**.

---

## 5. Netlify Deployment & Environment Variables

1. Push your repository to GitHub (verify `.env` is **not** staged with `git status`).
2. In [Netlify](https://app.netlify.com/), click **Add new site → Import an existing project** → choose your repo → click **Deploy site**.
   - Netlify automatically reads [netlify.toml](../netlify.toml) (`functions = "netlify/functions"`, `publish = "public"`, `node_bundler = "esbuild"`).
3. Go to **Project configuration → Environment variables** and add:

| Variable | Required | Scope | Deploy Contexts |
| :--- | :---: | :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `TELEGRAM_WEBHOOK_SECRET` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `ALLOWED_TELEGRAM_USER_IDS` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `GEMINI_API_KEY` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `GOOGLE_SPREADSHEET_ID` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `GOOGLE_PRIVATE_KEY` | Yes | All scopes (must include **Functions**) | Same value for all deploy contexts |
| `DEFAULT_ACCOUNT` | No | All scopes (e.g., `BCA`) | Same value for all deploy contexts |

> [!IMPORTANT]
> - Paste values **without** surrounding `"..."` quotes in Netlify UI.
> - Use **Same value for all deploy contexts** so `Production` never accidentally holds a stale value.
> - Netlify freezes env vars at deploy time — after adding or editing any variable, click **Deploys → Trigger deploy → Clear cache and deploy site**.
> - Ensure **Visitor access / Password protection** is OFF (**Project configuration → Access & security**) so Telegram's webhook requests aren't blocked with `401`.

---

## 6. Register Webhook & Smoke-Test

1. In your **local `.env`**, set your live Netlify webhook URL:
   ```env
   WEBHOOK_PUBLIC_URL=https://<your-site>.netlify.app/api/telegram/webhook
   ```
   *(Not needed in Netlify env vars — only used by the local CLI script.)*

2. Register the webhook and Telegram slash command menu:
   ```powershell
   npm run webhook:set
   ```
   Both `setWebhook` and `setMyCommands` should return `"ok": true`.

3. **Smoke-test in Telegram:**
   - `/help` — verifies Telegram ↔ Netlify webhook delivery and user allowlist
   - `/sync` — verifies Google Sheets Service Account access and loads live `Config` lists
   - `/balance` — verifies `Overview` summary reading
   - `nasi goreng telur 15rb gopay` — verifies Gemini AI parsing → Preview card → tap **✅ Confirm** → verify new row in `Tracker` (with auto-`Month` intact) → tap **↩️ Undo** to cleanly remove the test row

---

## 7. Day-to-Day Operations & Pausing the Bot

| Task | Command / Action |
| :--- | :--- |
| **Regular code updates** | Just `git push` — Netlify auto-deploys; **no need** to re-run `webhook:set`. |
| **Re-register webhook / flush stuck queue** | `npm run webhook:set` *(only needed if you change Netlify URL, `TELEGRAM_WEBHOOK_SECRET`, `BOT_COMMANDS`, or want to drop pending updates)*. |
| **Inspect webhook health** | `npm run webhook:info` *(check `pending_update_count` and `last_error_message`)*. |
| **Temporarily pause the bot** | `npm run webhook:delete` *(stops all Telegram webhook calls immediately; run `npm run webhook:set` to resume)*. |
| **Permanently disable on Telegram** | Send `/revoke` (invalidates token) or `/deletebot` (permanent) to `@BotFather`. |

---

## 8. Troubleshooting Quick Reference

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `webhook:info` shows `401 Unauthorized` | `TELEGRAM_WEBHOOK_SECRET` mismatch, Netlify wasn't redeployed after editing env vars, or Netlify Password Protection is enabled. | Verify secret in Netlify (**Same value for all deploy contexts**), redeploy, then run `npm run webhook:set`. |
| Bot ignores all messages (`pending_update_count: 0`) | `ALLOWED_TELEGRAM_USER_IDS` doesn't match your numeric Telegram ID. | Check your ID via `@userinfobot`, update Netlify env var, and redeploy. |
| Bot hangs / Netlify log shows `Duration: 30000 ms` + growing `pending_update_count` | A stuck update at the front of Telegram's FIFO queue. | Deploy latest code (8s AI timeout + fallback), then run `npm run webhook:set` (drops pending updates). |
| Natural language returns `401 API error occurred` | `GEMINI_API_KEY` in Netlify `Production` context is wrong or missing. | Set `GEMINI_API_KEY` to **Same value for all deploy contexts** with your `AQ.` key and redeploy. |
| Google Sheets `403` / `404` error | Service account email isn't shared on the spreadsheet, or `GOOGLE_SPREADSHEET_ID` is wrong. | Share the sheet with `GOOGLE_SERVICE_ACCOUNT_EMAIL` as **Editor**. |
