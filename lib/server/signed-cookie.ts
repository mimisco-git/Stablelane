import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Tamper-proof cookie values: base64url(JSON payload) + "." + base64url(HMAC-SHA256).
 * The payload carries its own expiry, so a copied or edited cookie stops working.
 * Secret: WALLET_SESSION_SECRET (32+ random characters). Without it, production refuses to sign.
 */
function secret(): string | null {
  const s = process.env.WALLET_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-wallet-session-secret-change-me-0000";
  return null;
}

export function signingAvailable() {
  return secret() !== null;
}

const b64 = (buf: Buffer) => buf.toString("base64url");

export function sign(payload: Record<string, unknown>, ttlSeconds: number): string {
  const key = secret();
  if (!key) throw new Error("WALLET_SESSION_SECRET is not configured.");
  const body = b64(Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })));
  const mac = b64(createHmac("sha256", key).update(body).digest());
  return `${body}.${mac}`;
}

export function verify<T extends Record<string, unknown>>(token: string | undefined): (T & { exp: number }) | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp: number };
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}
