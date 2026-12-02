import { cookies, headers } from "next/headers";
import { sign, signingAvailable } from "@/lib/server/signed-cookie";

const CHALLENGE_TTL = 60 * 10; // 10 minutes, enforced by the signature, not just the browser

export async function POST() {
  if (!signingAvailable()) {
    return Response.json({ ok: false, error: "Wallet sign-in isn't configured on this deployment." }, { status: 503 });
  }
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const issuedAt = new Date().toISOString();
  const headerStore = await headers();
  const host = headerStore.get("host") || "localhost:3000";
  const protocol = host.includes("localhost") ? "http" : "https";
  const secure = !host.includes("localhost");

  const cookieStore = await cookies();
  cookieStore.set("stablelane_wallet_challenge", sign({ nonce, issuedAt }, CHALLENGE_TTL), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/api/wallet-auth",
    maxAge: CHALLENGE_TTL,
  });

  return Response.json({ nonce, issuedAt, domain: host, uri: `${protocol}://${host}` });
}
