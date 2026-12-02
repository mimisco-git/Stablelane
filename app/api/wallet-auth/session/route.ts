import { cookies } from "next/headers";
import { verify } from "@/lib/server/signed-cookie";

/** The verified wallet for this browser, read from the signed session cookie. */
export async function GET() {
  const cookieStore = await cookies();
  const session = verify<{ address: string; verifiedAt: string }>(cookieStore.get("stablelane_wallet_session")?.value);
  return Response.json({
    verified: Boolean(session),
    address: session?.address ?? null,
    issuedAt: session?.verifiedAt ?? null,
  });
}
