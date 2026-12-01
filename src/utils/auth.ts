import crypto from "node:crypto";
import { getEnv } from "./env.js";

/**
 * Constant-time check for Telegram's X-Telegram-Bot-Api-Secret-Token header.
 */
export function verifyWebhookSecret(req: Request): boolean {
  const expected = getEnv("TELEGRAM_WEBHOOK_SECRET")?.trim();
  if (!expected) {
    return false;
  }
  const received = req.headers.get("x-telegram-bot-api-secret-token")?.trim();
  if (!received) {
    return false;
  }
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Checks whether a Telegram numeric user ID is in ALLOWED_TELEGRAM_USER_IDS.
 */
export function isAllowedTelegramUser(userId: number | undefined): boolean {
  if (typeof userId !== "number") {
    return false;
  }
  const raw = getEnv("ALLOWED_TELEGRAM_USER_IDS")?.trim();
  if (!raw) {
    return false;
  }
  const allowed = raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowed.includes(String(userId));
}
