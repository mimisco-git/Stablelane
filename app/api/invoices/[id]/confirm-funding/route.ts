import { NextResponse } from "next/server";
import { createPublicClient, defineChain, http, isAddress, isHash, parseUnits, getAddress, type Hash } from "viem";
import { FACTORY_ABI, ESCROW_ABI } from "@/lib/escrow-abi";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { clientFundedEmail, ownerFundedEmail, sendEmail } from "@/lib/server/email";

// Marks an invoice as funded, but only after reading the escrow state from the chain.
// The browser can no longer write escrow status directly (see supabase/migrations/20261130_security_fixes.sql).

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const chainId = Number(process.env.NEXT_PUBLIC_ARC_CHAIN_ID || 5042002);
const rpcUrl = process.env.ARC_RPC_URL || process.env.NEXT_PUBLIC_ARC_RPC_URL || "https://rpc.testnet.arc.io";
const arc = defineChain({
  id: chainId,
  name: "Arc",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
});
const FACTORY = process.env.NEXT_PUBLIC_TESTNET_ESCROW_FACTORY_ADDRESS || "";
const TOKENS: Record<string, string> = {
  USDC: process.env.NEXT_PUBLIC_ARC_TESTNET_USDC || "0x3600000000000000000000000000000000000000",
  EURC: process.env.NEXT_PUBLIC_ARC_TESTNET_EURC || "0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a",
};
// Escrows normally pay the freelancer directly (router = 0x0). A router is accepted only when split payouts are enabled.
const ALLOWED_ROUTER = process.env.NEXT_PUBLIC_ENABLE_SPLIT_ROUTER === "true" ? process.env.NEXT_PUBLIC_TESTNET_ESCROW_ROUTER_ADDRESS || "" : "";
const ZERO = "0x0000000000000000000000000000000000000000";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ ok: false, error: "Invalid invoice id." }, { status: 400 });

  let body: { txHash?: string } = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const txHash = body.txHash || "";
  if (!isHash(txHash)) return NextResponse.json({ ok: false, error: "Invalid transaction hash." }, { status: 400 });

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Server is missing SUPABASE_SERVICE_ROLE_KEY." }, { status: 503 });
  }
  if (!isAddress(FACTORY)) {
    return NextResponse.json({ ok: false, error: "Escrow factory address not configured." }, { status: 503 });
  }

  const { data: invoice, error } = await supabase
    .from("invoice_drafts")
    .select("id, owner_id, title, client_name, client_email, amount, currency, escrow_status, freelancer_wallet")
    .eq("id", id)
    .maybeSingle();
  if (error || !invoice) return NextResponse.json({ ok: false, error: "Invoice not found." }, { status: 404 });

  // Already confirmed: return success without sending emails again.
  if (invoice.escrow_status === "funded") return NextResponse.json({ ok: true, alreadyFunded: true });

  const chain = createPublicClient({ chain: arc, transport: http(rpcUrl) });

  try {
    // 1. The escrow must be the one our factory registered for this invoice.
    const escrow = (await chain.readContract({
      address: FACTORY as `0x${string}`,
      abi: FACTORY_ABI,
      functionName: "getEscrowByInvoice",
      args: [id],
    })) as `0x${string}`;
    if (!isAddress(escrow) || /^0x0{40}$/i.test(escrow)) {
      return NextResponse.json({ ok: false, error: "No escrow registered for this invoice." }, { status: 409 });
    }

    // 2. The funding transaction must have succeeded and been sent to that escrow.
    const receipt = await chain.getTransactionReceipt({ hash: txHash as Hash });
    if (receipt.status !== "success" || !receipt.to || getAddress(receipt.to) !== getAddress(escrow)) {
      return NextResponse.json({ ok: false, error: "Transaction does not fund this invoice's escrow." }, { status: 409 });
    }

    // 3. The escrow must report itself funded, for the invoice amount, in the invoice's currency,
    //    paying the invoice's freelancer wallet. Anyone can register an escrow for a public invoice id,
    //    so every term is checked against the database, not trusted from the chain alone.
    const [funded, total, token, payee, router, cancelled] = await Promise.all([
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "funded" }) as Promise<boolean>,
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "totalAmount" }) as Promise<bigint>,
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "token" }) as Promise<string>,
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "freelancer" }) as Promise<string>,
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "router" }) as Promise<string>,
      chain.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "cancelled" }) as Promise<boolean>,
    ]);
    const expected = parseUnits(String(invoice.amount ?? 0), 6);
    const expectedToken = TOKENS[invoice.currency === "EURC" ? "EURC" : "USDC"];
    const routerOk = getAddress(router) === getAddress(ZERO) || (isAddress(ALLOWED_ROUTER) && getAddress(router) === getAddress(ALLOWED_ROUTER));
    if (!funded || cancelled || total !== expected) {
      return NextResponse.json({ ok: false, error: "Escrow is not funded for the invoice amount." }, { status: 409 });
    }
    if (!isAddress(expectedToken) || getAddress(token) !== getAddress(expectedToken)) {
      return NextResponse.json({ ok: false, error: "Escrow holds a different token than the invoice currency." }, { status: 409 });
    }
    if (!invoice.freelancer_wallet || !isAddress(invoice.freelancer_wallet) || getAddress(payee) !== getAddress(invoice.freelancer_wallet)) {
      return NextResponse.json({ ok: false, error: "Escrow does not pay this invoice's payout wallet." }, { status: 409 });
    }
    if (!routerOk) {
      return NextResponse.json({ ok: false, error: "Escrow uses an unexpected payout router." }, { status: 409 });
    }

    // 4. Record it. The status filter keeps two racing requests from both sending emails.
    const { data: updated, error: updateError } = await supabase
      .from("invoice_drafts")
      .update({
        status: "In escrow",
        escrow_status: "funded",
        escrow_address: getAddress(escrow),
        funding_tx_hash: txHash,
      })
      .eq("id", id)
      .neq("escrow_status", "funded")
      .select("id");
    if (updateError) throw updateError;
    if (!updated?.length) return NextResponse.json({ ok: true, alreadyFunded: true });

    // 5. Notify, best effort. Recipients come from the database, never from the request.
    const emailData = {
      id,
      title: invoice.title,
      clientName: invoice.client_name,
      amount: String(invoice.amount ?? 0),
      currency: invoice.currency,
      escrowAddress: getAddress(escrow),
    };
    try {
      const { data: profile } = await supabase
        .from("workspace_profiles")
        .select("contact_email")
        .eq("user_id", invoice.owner_id)
        .maybeSingle();
      let ownerEmail = (profile as { contact_email?: string } | null)?.contact_email?.trim();
      if (!ownerEmail) {
        // No contact email saved in settings: fall back to the address the owner signs in with.
        const { data: owner } = await supabase.auth.admin.getUserById(invoice.owner_id);
        ownerEmail = owner?.user?.email ?? undefined;
      }
      if (ownerEmail) await sendEmail({ to: ownerEmail, ...ownerFundedEmail(emailData) });
      if (invoice.client_email) await sendEmail({ to: invoice.client_email, ...clientFundedEmail(emailData) });
    } catch (e) {
      console.error("confirm-funding email error:", e);
    }

    return NextResponse.json({ ok: true, escrowAddress: getAddress(escrow) });
  } catch (e) {
    console.error("confirm-funding error:", e);
    return NextResponse.json({ ok: false, error: "Could not verify the escrow on-chain. Try again shortly." }, { status: 502 });
  }
}
