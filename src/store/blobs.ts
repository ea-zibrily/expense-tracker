import { getStore } from "@netlify/blobs";
import type {
  ActiveEditSession,
  DraftRecord,
  SavedRecord,
  SheetConfig,
} from "../types.js";
import { getEnv } from "../utils/env.js";

const DRAFT_TTL_MS = 15 * 60 * 1000; // 15 minutes
const EDIT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const UNDO_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CONFIG_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getStateStore() {
  // Isolate production vs deploy-preview/local-dev stores so previews never touch prod state
  const context = getEnv("CONTEXT") ?? "dev";
  const storeName =
    context === "production" ? "bot-state-prod" : "bot-state-preview";
  return getStore({ name: storeName, consistency: "strong" });
}

function draftKey(userId: number, draftId: string): string {
  return `draft/${userId}/${draftId}`;
}

function activeEditKey(userId: number): string {
  return `edit/${userId}`;
}

function savedKey(userId: number, saveId: string): string {
  return `saved/${userId}/${saveId}`;
}

const CONFIG_CACHE_KEY = "cache/config";

export async function saveDraft(
  draft: Omit<DraftRecord, "createdAt" | "expiresAt"> & {
    createdAt?: number;
    expiresAt?: number;
  }
): Promise<DraftRecord> {
  const now = Date.now();
  const record: DraftRecord = {
    ...draft,
    createdAt: draft.createdAt ?? now,
    expiresAt: draft.expiresAt ?? now + DRAFT_TTL_MS,
  };
  const store = getStateStore();
  await store.setJSON(draftKey(record.userId, record.id), record);
  return record;
}

export async function getDraft(
  userId: number,
  draftId: string
): Promise<DraftRecord | null> {
  const store = getStateStore();
  const key = draftKey(userId, draftId);
  const record = (await store.get(key, { type: "json" })) as DraftRecord | null;
  if (record === null) return null;
  if (record.expiresAt < Date.now()) {
    await store.delete(key);
    return null;
  }
  return record;
}

export async function deleteDraft(
  userId: number,
  draftId: string
): Promise<void> {
  const store = getStateStore();
  await store.delete(draftKey(userId, draftId));
}

export async function setActiveEdit(
  userId: number,
  session: Omit<ActiveEditSession, "expiresAt">
): Promise<ActiveEditSession> {
  const record: ActiveEditSession = {
    ...session,
    expiresAt: Date.now() + EDIT_TTL_MS,
  };
  const store = getStateStore();
  await store.setJSON(activeEditKey(userId), record);
  return record;
}

export async function getActiveEdit(
  userId: number
): Promise<ActiveEditSession | null> {
  const store = getStateStore();
  const key = activeEditKey(userId);
  const record = (await store.get(key, {
    type: "json",
  })) as ActiveEditSession | null;
  if (record === null) return null;
  if (record.expiresAt < Date.now()) {
    await store.delete(key);
    return null;
  }
  return record;
}

export async function clearActiveEdit(userId: number): Promise<void> {
  const store = getStateStore();
  await store.delete(activeEditKey(userId));
}

export async function saveUndoRecord(
  record: Omit<SavedRecord, "savedAt" | "expiresAt">
): Promise<SavedRecord> {
  const now = Date.now();
  const full: SavedRecord = {
    ...record,
    savedAt: now,
    expiresAt: now + UNDO_TTL_MS,
  };
  const store = getStateStore();
  await store.setJSON(savedKey(full.userId, full.id), full);
  return full;
}

export async function getUndoRecord(
  userId: number,
  saveId: string
): Promise<SavedRecord | null> {
  const store = getStateStore();
  const key = savedKey(userId, saveId);
  const record = (await store.get(key, { type: "json" })) as SavedRecord | null;
  if (record === null) return null;
  if (record.expiresAt < Date.now()) {
    await store.delete(key);
    return null;
  }
  return record;
}

export async function deleteUndoRecord(
  userId: number,
  saveId: string
): Promise<void> {
  const store = getStateStore();
  await store.delete(savedKey(userId, saveId));
}

export async function getCachedConfig(): Promise<SheetConfig | null> {
  const store = getStateStore();
  const cached = (await store.get(CONFIG_CACHE_KEY, {
    type: "json",
  })) as SheetConfig | null;
  if (cached === null) return null;
  if (Date.now() - cached.fetchedAt > CONFIG_CACHE_TTL_MS) {
    return null;
  }
  return cached;
}

export async function setCachedConfig(config: SheetConfig): Promise<void> {
  const store = getStateStore();
  await store.setJSON(CONFIG_CACHE_KEY, config);
}

export async function clearCachedConfig(): Promise<void> {
  const store = getStateStore();
  await store.delete(CONFIG_CACHE_KEY);
}
