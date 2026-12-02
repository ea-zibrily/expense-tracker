import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Lightweight .env loader for local CLI usage (zero extra dependencies)
function loadDotEnv(): void {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
const webhookUrl = process.env.WEBHOOK_PUBLIC_URL?.trim();

if (!token) {
  console.error("Missing TELEGRAM_BOT_TOKEN in .env or environment.");
  process.exit(1);
}

const BOT_COMMANDS = [
  { command: "exp", description: "Log an expense: /exp <amt> <cat> <acc> <item>" },
  { command: "inc", description: "Log an income: /inc <amt> <cat> <acc> <item>" },
  { command: "tf", description: "Log a transfer: /tf <amt> <from> <to>" },
  { command: "inv", description: "Log portfolio/debt: /inv <type> <amt> <target> <acc>" },
  { command: "balance", description: "Live account balances & total liquid" },
  { command: "budget", description: "Budget vs. Actual spending status" },
  { command: "networth", description: "Net Worth, Portfolio P&L & Debt" },
  { command: "summary", description: "Executive Overview KPIs" },
  { command: "sync", description: "Refresh categories & accounts from Config tab" },
  { command: "help", description: "Show usage examples & commands" },
];

async function callTelegram(method: string, body?: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

const action = process.argv[2] ?? "info";

if (action === "set") {
  if (!webhookUrl || !secret) {
    console.error(
      "Missing WEBHOOK_PUBLIC_URL or TELEGRAM_WEBHOOK_SECRET in .env."
    );
    process.exit(1);
  }
  const hookRes = await callTelegram("setWebhook", {
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  });
  console.log("setWebhook:", JSON.stringify(hookRes, null, 2));

  const cmdRes = await callTelegram("setMyCommands", {
    commands: BOT_COMMANDS,
  });
  console.log("setMyCommands:", JSON.stringify(cmdRes, null, 2));
} else if (action === "delete") {
  const res = await callTelegram("deleteWebhook", { drop_pending_updates: false });
  console.log("deleteWebhook:", JSON.stringify(res, null, 2));
} else {
  const res = await callTelegram("getWebhookInfo");
  console.log("getWebhookInfo:", JSON.stringify(res, null, 2));
}
