import { NextResponse } from "next/server";
import { getAddress, isAddress } from "viem";
import { FACTORY_ABI, ESCROW_ABI } from "@/lib/escrow-abi";
import { arcClient, ESCROW_FACTORY, MILESTONE_REQUESTED } from "@/lib/server/arc";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { ownerConcernEmail, sendEmail } from "@/lib/server/email";

// A client raises a concern about a delivered milestone. Anyone with the invoice link can call this,
// so the request is only accepted for a milestone the freelancer has actually requested on-chain,
// it is rate-limited per invoice, and the recipient always comes from the database.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const MAX_PER_DAY = 5;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ ok: false, error: "Invalid invoice id." }, { status: 400 });

  let body: { milestoneIndex?: unknown; message?: unknown; replyEmail?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body */
  }
  const index = Number(body.milestoneIndex);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const replyEmail = typeof body.replyEmail === "string" && body.replyEmail.trim() ? body.replyEmail.trim() : null;
  if (!Number.isInteger(index) || index < 0 || index > 99) {
    return NextResponse.json({ ok: false, error: "Invalid milestone." }, { status: 400 });
  }
  if (message.length < 10 || message.length > 2000) {
    return NextResponse.json({ ok: false, error: "Please describe the problem in 10 to 2,000 characters." }, { status: 400 });
  }
  if (replyEmail && (replyEmail.length > 254 || !EMAIL_RE.test(replyEmail))) {
    return NextResponse.json({ ok: false, error: "That reply email doesn't look right." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ ok: false, error: "Server is missing SUPABASE_SERVICE_ROLE_KEY." }, { status: 503 });
  if (!isAddress(ESCROW_FACTORY)) return NextResponse.json({ ok: false, error: "Escrow factory address not configured." }, { status: 503 });

  const { data: invoice, error } = await supabase
    .from("invoice_drafts")
    .select("id, owner_id, title, client_name")
    .eq("id", id)
    .maybeSingle();
  if (error || !invoice) return NextResponse.json({ ok: false, error: "Invoice not found." }, { status: 404 });

  // The milestone must exist in this invoice's escrow and be waiting for the client's review.
  const chain = arcClient();
  let milestoneTitle = "";
  let autoReleaseAt: Date;
  try {
    const escrow = (await chain.readContract({
      address: ESCROW_FACTORY as `0x${string}`,
      abi: FACTORY_ABI,
      functionName: "getEscrowByInvoice",
      args: [id],
    })) as `0x${string}`;
    if (!isAddress(escrow) || /^0x0{40}$/i.test(escrow)) {
      return NextResponse.json({ ok: false, error: "This invoice has no escrow yet." }, { status: 409 });
    }
    const address = getAddress(escrow);
    const [count, windowSeconds] = await Promise.all([
      chain.readContract({ address, abi: ESCROW_ABI, functionName: "getMilestoneCount" }) as Promise<bigint>,
      chain.readContract({ address, abi: ESCROW_ABI, functionName: "disputeWindow" }) as Promise<bigint>,
    ]);
    if (BigInt(index) >= count) return NextResponse.json({ ok: false, error: "Invalid milestone." }, { status: 400 });
    const [title, , status, requestedAt] = (await chain.readContract({
      address,
      abi: ESCROW_ABI,
      functionName: "getMilestone",
      args: [BigInt(index)],
    })) as readonly [string, bigint, number, bigint];
    if (Number(status) !== MILESTONE_REQUESTED) {
      return NextResponse.json({ ok: false, error: "This milestone isn't waiting for your review." }, { status: 409 });
    }
    milestoneTitle = title || `Milestone ${index + 1}`;
    autoReleaseAt = new Date(Number(requestedAt + windowSeconds) * 1000);
  } catch (err) {
    console.error("concern chain check failed", err);
    return NextResponse.json({ ok: false, error: "Couldn't reach the Arc network. Try again in a minute." }, { status: 502 });
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count: recent } = await supabase
    .from("milestone_concerns")
    .select("id", { count: "exact", head: true })
    .eq("invoice_id", id)
    .gte("created_at", since);
  if ((recent ?? 0) >= MAX_PER_DAY) {
    return NextResponse.json({ ok: false, error: "Several concerns were already sent today. The sender has been notified." }, { status: 429 });
  }

  const { error: insertError } = await supabase
    .from("milestone_concerns")
    .insert({ invoice_id: id, milestone_index: index, message, reply_email: replyEmail });
  if (insertError) {
    console.error("concern insert failed", insertError);
    return NextResponse.json({ ok: false, error: "Couldn't save your concern. Try again." }, { status: 500 });
  }

  // Notify the freelancer, best effort. The address comes from the database, never from the request.
  let emailed = false;
  try {
    const { data: profile } = await supabase.from("workspace_profiles").select("contact_email").eq("user_id", invoice.owner_id).maybeSingle();
    let ownerEmail = (profile as { contact_email?: string } | null)?.contact_email?.trim();
    if (!ownerEmail) {
      const { data: owner } = await supabase.auth.admin.getUserById(invoice.owner_id);
      ownerEmail = owner?.user?.email ?? undefined;
    }
    if (ownerEmail) {
      const sent = await sendEmail({
        to: ownerEmail,
        replyTo: replyEmail ?? undefined,
        ...ownerConcernEmail({
          invoiceId: id,
          invoiceTitle: invoice.title,
          clientName: invoice.client_name,
          milestoneTitle,
          message,
          replyEmail,
          autoReleaseAt,
        }),
      });
      emailed = sent.sent;
    }
  } catch (err) {
    console.error("concern email failed", err);
  }

  return NextResponse.json({ ok: true, emailed, autoReleaseAt: autoReleaseAt.toISOString() });
}
