import crypto from "node:crypto";
import { requireEnv } from "../utils/env.js";

const SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function normalizePrivateKey(raw: string): string {
  // Handle escaped "\n" in single-line environment variables
  return raw.replace(/\\n/g, "\n").trim();
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.accessToken;
  }

  const email = requireEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  const privateKey = normalizePrivateKey(requireEnv("GOOGLE_PRIVATE_KEY"));

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: email,
      scope: SHEETS_SCOPE,
      aud: OAUTH_TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google OAuth token exchange failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 120) * 1000,
  };
  return cachedToken.accessToken;
}

export interface ValueRange {
  range: string;
  values?: (string | number | boolean | null)[][];
}

export async function sheetsBatchGet(
  ranges: string[],
  valueRenderOption: "FORMATTED_VALUE" | "UNFORMATTED_VALUE" = "UNFORMATTED_VALUE"
): Promise<ValueRange[]> {
  const spreadsheetId = requireEnv("GOOGLE_SPREADSHEET_ID");
  const token = await getAccessToken();

  const params = new URLSearchParams({ valueRenderOption });
  for (const r of ranges) {
    params.append("ranges", r);
  }

  const url = `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${params.toString()}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Sheets batchGet failed (${res.status}): ${body}`);
  }

  const json = (await res.json()) as { valueRanges?: ValueRange[] };
  return json.valueRanges ?? [];
}

export async function sheetsBatchUpdate(
  data: { range: string; values: (string | number)[][] }[]
): Promise<void> {
  const spreadsheetId = requireEnv("GOOGLE_SPREADSHEET_ID");
  const token = await getAccessToken();

  const url = `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      valueInputOption: "USER_ENTERED",
      data,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Sheets batchUpdate failed (${res.status}): ${body}`);
  }
}

export async function sheetsBatchClear(ranges: string[]): Promise<void> {
  const spreadsheetId = requireEnv("GOOGLE_SPREADSHEET_ID");
  const token = await getAccessToken();

  const url = `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchClear`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ranges }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Sheets batchClear failed (${res.status}): ${body}`);
  }
}
