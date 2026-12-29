export function getDatabaseUrl(): string {
  const url = (process.env.DATABASE_URL1 ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL)?.trim();
  if (!url) {
    throw new Error("DATABASE_URL or DIRECT_URL must be set.");
  }
  return url;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET must be set.");
  }
  return secret;
}

export function getSessionSecretBytes(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

export function getGeminiApiKey(): string {
  const key = (process.env.GEMINI_API_KEY1 ?? process.env.GEMINI_API_KEY)?.trim();
  if (!key) {
    throw new Error("GEMINI_API_KEY must be set.");
  }
  return key;
}
