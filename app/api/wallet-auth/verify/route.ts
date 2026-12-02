import { cookies, headers } from "next/headers";
import { getAddress, isAddress, verifyMessage } from "viem";
import { buildWalletAuthMessage } from "@/lib/wallet-auth";
import { ARC } from "@/lib/arc-network";
import { sign, verify } from "@/lib/server/signed-cookie";

type VerifyPayload = { address?: string; signature?: string; chainId?: number };

const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VerifyPayload;
    const address = body.address || "";
    const signature = body.signature || "";
    const chainId = Number(body.chainId || 0);

    if (!isAddress(address) || !/^0x[0-9a-fA-F]+$/.test(signature) || !chainId) {
      return Response.json({ ok: false, error: "Missing wallet verification payload." }, { status: 400 });
    }
    if (chainId !== ARC.chainId) {
      return Response.json({ ok: false, error: `Switch your wallet to ${ARC.chainName} and try again.` }, { status: 400 });
    }

    const cookieStore = await cookies();
    // The challenge is signed and time-limited, so it can't be edited or reused after 10 minutes.
    const challenge = verify<{ nonce: string; issuedAt: string }>(cookieStore.get("stablelane_wallet_challenge")?.value);
    if (!challenge) {
      return Response.json({ ok: false, error: "Verification challenge expired. Request a new challenge." }, { status: 400 });
    }

    const headerStore = await headers();
    const host = headerStore.get("host") || "localhost:3000";
    const protocol = host.includes("localhost") ? "http" : "https";
    const message = buildWalletAuthMessage({
      address,
      nonce: challenge.nonce,
      domain: host,
      uri: `${protocol}://${host}`,
      chainId,
      issuedAt: challenge.issuedAt,
    });

    const valid = await verifyMessage({ address: address as `0x${string}`, message, signature: signature as `0x${string}` });
    if (!valid) {
      return Response.json({ ok: false, error: "Wallet signature could not be verified." }, { status: 401 });
    }

    const verifiedAt = new Date().toISOString();
    const secure = !host.includes("localhost");
    cookieStore.set("stablelane_wallet_session", sign({ address: getAddress(address), verifiedAt }, SESSION_TTL), {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: SESSION_TTL,
    });
    // One-time challenge: remove it so the same signature can't be replayed.
    cookieStore.delete({ name: "stablelane_wallet_challenge", path: "/api/wallet-auth" });
    // Retire the old unsigned cookies.
    cookieStore.delete("stablelane_wallet_verified");
    cookieStore.delete("stablelane_wallet_verified_at");

    return Response.json({ ok: true, address: getAddress(address) });
  } catch {
    return Response.json({ ok: false, error: "Wallet verification failed." }, { status: 500 });
  }
}
