import crypto from "node:crypto";
import type { EditableField, Transaction } from "../types.js";
import { fetchSheetConfig } from "../sheets/config.js";
import {
  undoTransactionInSheet,
  writeTransactionToSheet,
} from "../sheets/writer.js";
import {
  clearActiveEdit,
  deleteDraft,
  deleteUndoRecord,
  getDraft,
  getUndoRecord,
  saveDraft,
  saveUndoRecord,
  setActiveEdit,
} from "../store/blobs.js";
import {
  buildEditMenuKeyboard,
  buildPickerKeyboard,
  buildPreviewKeyboard,
  buildUndoKeyboard,
  formatPreviewCard,
  formatSavedCard,
  formatTransactionDetails,
  getPickerOptionsForField,
} from "./formatter.js";
import {
  answerCallbackQuery,
  editMessageText,
  sendMessage,
  type TelegramCallbackQuery,
} from "./telegram.js";

function shortId(): string {
  return crypto.randomBytes(4).toString("hex");
}

function applyPickerField(
  tx: Transaction,
  field: EditableField,
  value: string
): Transaction {
  if (field === "category" && (tx.kind === "expense" || tx.kind === "income")) {
    return { ...tx, category: value };
  }
  if (
    field === "account" &&
    (tx.kind === "expense" || tx.kind === "income" || tx.kind === "portfolio")
  ) {
    return { ...tx, account: value };
  }
  if (field === "fromAccount" && tx.kind === "transfer") {
    return { ...tx, fromAccount: value };
  }
  if (field === "toAccount" && tx.kind === "transfer") {
    return { ...tx, toAccount: value };
  }
  if (field === "txType" && tx.kind === "portfolio") {
    return { ...tx, txType: value };
  }
  if (field === "target" && tx.kind === "portfolio") {
    return { ...tx, target: value };
  }
  return tx;
}

const TEXT_EDIT_PROMPTS: Partial<Record<EditableField, string>> = {
  amount: "💵 Send the new <b>Amount</b> (e.g. <code>45rb</code> or <code>150000</code>):",
  date: "📅 Send the new <b>Date</b> (e.g. <code>2026-12-01</code>, <code>today</code>, or <code>yesterday</code>):",
  allocation: "📝 Send the new <b>Allocation</b> title:",
  notes: "🗒️ Send the new <b>Notes</b> (or <code>-</code> to clear):",
};

export async function handleCallbackQuery(
  query: TelegramCallbackQuery
): Promise<void> {
  const userId = query.from.id;
  const chatId = query.message?.chat.id;
  const messageId = query.message?.message_id;
  const data = query.data ?? "";

  if (!chatId || !messageId) {
    await answerCallbackQuery(query.id);
    return;
  }

  const parts = data.split(":");
  const action = parts[0];

  // Confirm & write to Sheets
  if (action === "c") {
    const draftId = parts[1] ?? "";
    const draft = await getDraft(userId, draftId);
    if (!draft) {
      await answerCallbackQuery(query.id, "Draft expired or already processed.", true);
      return;
    }

    await answerCallbackQuery(query.id, "Saving to Google Sheets...");
    await clearActiveEdit(userId).catch(() => {});

    const writeResult = await writeTransactionToSheet(draft.transaction);
    await deleteDraft(userId, draftId);

    const saveId = shortId();
    await saveUndoRecord({
      id: saveId,
      userId,
      sheetName: writeResult.sheetName,
      rowNumber: writeResult.rowNumber,
      ranges: writeResult.ranges,
      transaction: draft.transaction,
    });

    await editMessageText(
      chatId,
      messageId,
      formatSavedCard(
        draft.transaction,
        writeResult.sheetName,
        writeResult.rowNumber
      ),
      buildUndoKeyboard(saveId)
    );
    return;
  }

  // Cancel draft
  if (action === "x") {
    const draftId = parts[1] ?? "";
    await deleteDraft(userId, draftId).catch(() => {});
    await clearActiveEdit(userId).catch(() => {});
    await answerCallbackQuery(query.id, "Cancelled.");
    await editMessageText(chatId, messageId, "❌ <b>Transaction cancelled.</b>");
    return;
  }

  // Open Edit menu
  if (action === "e") {
    const draftId = parts[1] ?? "";
    const draft = await getDraft(userId, draftId);
    if (!draft) {
      await answerCallbackQuery(query.id, "Draft expired.", true);
      return;
    }
    await answerCallbackQuery(query.id);
    await editMessageText(
      chatId,
      messageId,
      `${formatPreviewCard(draft.transaction)}\n\n<i>Select a field to edit:</i>`,
      buildEditMenuKeyboard(draftId, draft.transaction)
    );
    return;
  }

  // Back to Preview card
  if (action === "b") {
    const draftId = parts[1] ?? "";
    const draft = await getDraft(userId, draftId);
    if (!draft) {
      await answerCallbackQuery(query.id, "Draft expired.", true);
      return;
    }
    await clearActiveEdit(userId).catch(() => {});
    await answerCallbackQuery(query.id);
    await editMessageText(
      chatId,
      messageId,
      formatPreviewCard(draft.transaction),
      buildPreviewKeyboard(draftId)
    );
    return;
  }

  // Select field to edit
  if (action === "ef") {
    const draftId = parts[1] ?? "";
    const field = parts[2] as EditableField;
    const draft = await getDraft(userId, draftId);
    if (!draft) {
      await answerCallbackQuery(query.id, "Draft expired.", true);
      return;
    }

    const config = await fetchSheetConfig();
    const pickerOptions = getPickerOptionsForField(
      field,
      draft.transaction,
      config
    );

    if (pickerOptions && pickerOptions.length > 0) {
      await answerCallbackQuery(query.id);
      await editMessageText(
        chatId,
        messageId,
        `${formatPreviewCard(draft.transaction)}\n\n<i>Pick a new value for <b>${field}</b>:</i>`,
        buildPickerKeyboard(draftId, field, pickerOptions)
      );
      return;
    }

    // Free-text field edit
    await setActiveEdit(userId, {
      draftId,
      field,
      chatId,
      previewMessageId: messageId,
    });
    await answerCallbackQuery(query.id, `Type new ${field} in chat`);
    await sendMessage(
      chatId,
      TEXT_EDIT_PROMPTS[field] ?? `Send the new value for <b>${field}</b>:`
    );
    return;
  }

  // Apply picker option
  if (action === "ev") {
    const draftId = parts[1] ?? "";
    const field = parts[2] as EditableField;
    const optionIndex = Number(parts[3]);

    const draft = await getDraft(userId, draftId);
    if (!draft) {
      await answerCallbackQuery(query.id, "Draft expired.", true);
      return;
    }

    const config = await fetchSheetConfig();
    const options = getPickerOptionsForField(field, draft.transaction, config);
    const chosen = options?.[optionIndex];
    if (!chosen) {
      await answerCallbackQuery(query.id, "Option unavailable. Try /sync.", true);
      return;
    }

    const updatedTx = applyPickerField(draft.transaction, field, chosen);
    await saveDraft({ ...draft, transaction: updatedTx });
    await answerCallbackQuery(query.id, `Updated to ${chosen}`);
    await editMessageText(
      chatId,
      messageId,
      formatPreviewCard(updatedTx),
      buildPreviewKeyboard(draftId)
    );
    return;
  }

  // Undo saved transaction
  if (action === "u") {
    const saveId = parts[1] ?? "";
    const record = await getUndoRecord(userId, saveId);
    if (!record) {
      await answerCallbackQuery(
        query.id,
        "Undo window expired or already undone.",
        true
      );
      return;
    }

    await answerCallbackQuery(query.id, "Undoing transaction...");
    await undoTransactionInSheet(record.ranges);
    await deleteUndoRecord(userId, saveId);

    await editMessageText(
      chatId,
      messageId,
      [
        `↩️ <b>Undone</b> (cleared ${record.sheetName} Row ${record.rowNumber})`,
        "",
        formatTransactionDetails(record.transaction),
      ].join("\n")
    );
    return;
  }

  await answerCallbackQuery(query.id);
}
