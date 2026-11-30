
const FROM = "Stablelane <noreply@stablelane.vercel.app>";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://stablelane.vercel.app").replace(/\/$/, "");
}

export function explorerUrl() {
  return (process.env.NEXT_PUBLIC_ARC_EXPLORER_URL || "https://explorer.testnet.arc.io").replace(/\/$/, "");
}

/** Escapes text for safe use inside HTML element content and quoted attributes. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Strips characters that could break an email subject line. */
function cleanSubject(value: string) {
  return value.replace(/[\r\n]+/g, " ").slice(0, 200);
}

export async function sendEmail({ to, subject, html, replyTo }: { to: string; subject: string; html: string; replyTo?: string }) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { sent: false as const, reason: "No email configured" };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject: cleanSubject(subject), html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });

  if (!res.ok) {
    console.error("Resend error:", await res.text());
    return { sent: false as const, reason: "Email send failed" };
  }
  return { sent: true as const };
}

// ── Shared layout ─────────────────────────────────────────────────────────────
// Everything passed into these templates must already be escaped.

function layout(badge: string, body: string, footer: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0a120d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:560px;margin:40px auto;padding:0 20px;">
    <div style="margin-bottom:28px;">
      <img src="${siteUrl()}/brand/stablelane-mark.png" width="36" height="36" alt="" style="vertical-align:middle;margin-right:4px;border:0;">
      <span style="vertical-align:middle;font-size:22px;font-weight:700;color:#eaf2ff;letter-spacing:-0.035em;">Stable<span style="color:#00c8e4;">lane</span></span>
    </div>
    <div style="background:linear-gradient(180deg,rgba(14,25,18,.96),rgba(10,18,13,.92));border:1px solid rgba(255,255,255,0.08);border-radius:24px;padding:32px;">
      <div style="display:inline-block;background:rgba(201,255,96,.12);border-radius:999px;padding:4px 14px;margin-bottom:16px;">
        <span style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#c9ff60;">${badge}</span>
      </div>
      ${body}
    </div>
    <p style="text-align:center;font-size:12px;color:#3a4a3f;margin-top:24px;">${footer}</p>
  </div>
</body>
</html>`;
}

function amountBox(label: string, amountText: string) {
  return `<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:20px;margin-bottom:24px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#5f6e66;margin-bottom:6px;">${label}</div>
        <div style="font-size:28px;font-weight:700;color:#c9ff60;letter-spacing:-0.04em;">${amountText}</div>
      </div>`;
}

function escrowBlock(address: string) {
  return `<div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:16px;margin-bottom:24px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#5f6e66;margin-bottom:6px;">Escrow contract</div>
        <div style="font-family:monospace;font-size:13px;color:#85938b;word-break:break-all;">${address}</div>
      </div>
      <a href="${explorerUrl()}/address/${address}" style="display:block;text-align:center;padding:12px 24px;border-radius:999px;border:1px solid rgba(255,255,255,0.1);font-size:14px;font-weight:600;color:#85938b;text-decoration:none;">View on Arc Explorer</a>`;
}

type FundedInvoice = {
  id: string;
  title: string;
  clientName: string;
  amount: string;
  currency: string;
  escrowAddress: string; // must be a validated 0x address
};

export function ownerFundedEmail(inv: FundedInvoice) {
  const clientName = escapeHtml(inv.clientName);
  const title = escapeHtml(inv.title);
  const amountText = `${escapeHtml(inv.amount)} ${escapeHtml(inv.currency)}`;
  const body = `
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:600;color:#ecf4ec;letter-spacing:-0.04em;line-height:1.2;">${clientName} funded your escrow</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#85938b;">
        ${amountText} is now locked in a milestone escrow contract on Arc for
        <strong style="color:#ecf4ec;">${title}</strong>. Each milestone is released when the client approves it, or automatically 7 days after you mark it delivered.
      </p>
      ${amountBox("Amount locked", amountText)}
      <a href="${siteUrl()}/app/invoices/${encodeURIComponent(inv.id)}" style="display:block;background:#c9ff60;color:#08100b;text-align:center;padding:14px 24px;border-radius:999px;font-size:15px;font-weight:700;text-decoration:none;margin-bottom:16px;">Review invoice and milestones</a>
      ${escrowBlock(inv.escrowAddress)}`;
  return {
    subject: `${inv.clientName} funded your escrow: ${inv.amount} ${inv.currency} locked`,
    html: layout("Payment received", body, "Stablelane &middot; Stablecoin revenue OS on Arc"),
  };
}

export function clientFundedEmail(inv: FundedInvoice) {
  const title = escapeHtml(inv.title);
  const amountText = `${escapeHtml(inv.amount)} ${escapeHtml(inv.currency)}`;
  const body = `
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:600;color:#ecf4ec;letter-spacing:-0.04em;line-height:1.2;">Your escrow payment is locked</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#85938b;">
        Your payment of <strong style="color:#ecf4ec;">${amountText}</strong> for <strong style="color:#ecf4ec;">${title}</strong>
        is locked in a milestone escrow contract on Arc. Each milestone is released when you approve it, or automatically 7 days after it's marked delivered if you don't raise a concern.
      </p>
      ${amountBox("Amount locked in escrow", amountText)}
      ${escrowBlock(inv.escrowAddress)}`;
  return {
    subject: `Your escrow payment of ${inv.amount} ${inv.currency} is confirmed`,
    html: layout("Payment confirmed", body, "Stablelane &middot; Built on Arc"),
  };
}

export function welcomeEmail(displayName: string) {
  const name = escapeHtml(displayName);
  const steps = [
    ["1", "Create your first invoice", "Go to Invoices, add milestones, set an amount in USDC, and save."],
    ["2", "Send the payment link", "Copy the /pay/ link from the invoice page and send it to your client."],
    ["3", "Client funds escrow", "Your client connects their wallet and locks USDC before work starts."],
    ["4", "Approve and settle", "When work is done, the milestone is approved and funds release in under a second on Arc."],
  ];
  const stepHtml = steps
    .map(
      ([n, t, d]) => `
      <div style="display:flex;gap:16px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:12px;">
        <div style="flex-shrink:0;width:28px;height:28px;border-radius:50%;background:rgba(201,255,96,.12);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#c9ff60;">${n}</div>
        <div>
          <div style="font-size:14px;font-weight:600;color:#ecf4ec;margin-bottom:4px;">${t}</div>
          <div style="font-size:13px;color:#85938b;line-height:1.6;">${d}</div>
        </div>
      </div>`,
    )
    .join("");
  const body = `
      <h1 style="margin:0 0 12px;font-size:28px;font-weight:600;color:#ecf4ec;letter-spacing:-0.04em;line-height:1.2;">Your revenue lane is ready, ${name}.</h1>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.8;color:#85938b;">Stablelane is your stablecoin revenue OS on Arc. Get started in the next 5 minutes.</p>
      ${stepHtml}
      <a href="${siteUrl()}/app" style="display:block;background:#c9ff60;color:#08100b;text-align:center;padding:14px 24px;border-radius:999px;font-size:15px;font-weight:700;text-decoration:none;margin-top:24px;">Open your workspace</a>`;
  return {
    subject: "Welcome to Stablelane",
    html: layout("Welcome to Stablelane", body, "Built on Arc &middot; USDC settlement &middot; Zero platform fees"),
  };
}

type Concern = {
  invoiceId: string;
  invoiceTitle: string;
  clientName: string;
  milestoneTitle: string;
  message: string;
  replyEmail: string | null;
  autoReleaseAt: Date;
};

export function ownerConcernEmail(c: Concern) {
  const client = escapeHtml(c.clientName || "Your client");
  const milestone = escapeHtml(c.milestoneTitle);
  const title = escapeHtml(c.invoiceTitle);
  const message = escapeHtml(c.message).replace(/\n/g, "<br>");
  const when = escapeHtml(c.autoReleaseAt.toUTCString().replace(":00 GMT", " UTC"));
  const reply = c.replyEmail
    ? `Reply to this email to answer ${client} directly.`
    : `${client} didn't leave a reply address, so contact them the way you usually do.`;
  const body = `
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:600;color:#ecf4ec;letter-spacing:-0.04em;line-height:1.2;">${client} raised a concern</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#85938b;">
        About <strong style="color:#ecf4ec;">${milestone}</strong> on <strong style="color:#ecf4ec;">${title}</strong>.
      </p>
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:20px;margin-bottom:20px;font-size:15px;line-height:1.7;color:#d6e2d9;">${message}</div>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#85938b;">
        ${reply} The milestone still releases automatically on <strong style="color:#ecf4ec;">${when}</strong> unless the client approves it sooner.
      </p>
      <a href="${siteUrl()}/app/invoices/${encodeURIComponent(c.invoiceId)}" style="display:block;background:#c9ff60;color:#08100b;text-align:center;padding:14px 24px;border-radius:999px;font-size:15px;font-weight:700;text-decoration:none;">Open the invoice</a>`;
  return {
    subject: `${c.clientName || "Your client"} raised a concern about ${c.milestoneTitle}`,
    html: layout("Client concern", body, "Stablelane &middot; Stablecoin revenue OS on Arc"),
  };
}
