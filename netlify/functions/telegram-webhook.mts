import type { Config, Context } from "@netlify/functions";
import { handleCallbackQuery } from "../../src/bot/callbacks.js";
import { handleIncomingMessage } from "../../src/bot/commands.js";
import {
  answerCallbackQuery,
  sendMessage,
  type TelegramUpdate,
} from "../../src/bot/telegram.js";
import {
  isAllowedTelegramUser,
  verifyWebhookSecret,
} from "../../src/utils/auth.js";

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  if (!verifyWebhookSecret(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const userId = update.message?.from?.id ?? update.callback_query?.from.id;
  if (!isAllowedTelegramUser(userId)) {
    // Return 200 OK so Telegram does not keep retrying unauthorized updates
    if (update.callback_query) {
      await answerCallbackQuery(
        update.callback_query.id,
        "Access denied.",
        true
      ).catch(() => {});
    }
    return Response.json({ ok: true, ignored: true });
  }

  try {
    if (update.callback_query) {
      await handleCallbackQuery(update.callback_query);
    } else if (update.message) {
      await handleIncomingMessage(update.message);
    }
  } catch (err) {
    console.error("Telegram webhook handler error:", err);
    const chatId =
      update.message?.chat.id ?? update.callback_query?.message?.chat.id;
    const msg =
      err instanceof Error ? err.message : "Unexpected internal error.";
    if (chatId) {
      await sendMessage(
        chatId,
        `❌ <b>Error:</b> ${msg.slice(0, 300)}`
      ).catch(() => {});
    }
  }

  return Response.json({ ok: true });
};

export const config: Config = {
  path: "/api/telegram/webhook",
  method: "POST",
};
