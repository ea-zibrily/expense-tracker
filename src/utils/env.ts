import type {} from "@netlify/functions";

export function getEnv(key: string): string | undefined {
  if (typeof Netlify !== "undefined" && typeof Netlify.env?.get === "function") {
    return Netlify.env.get(key);
  }
  return process.env[key];
}

export function requireEnv(key: string): string {
  const value = getEnv(key)?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}
