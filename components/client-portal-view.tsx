"use client";
import { ARC } from "@/lib/arc-network";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { RemoteInvoiceDraftRow } from "@/lib/types";
import {
  Card,
  ClientPageShell,
  Eyebrow,
  StatePanel,
  formatDate,
  formatMoney,
  invoiceStatusPill,
} from "@/components/client/client-ui";

type ClientInfo = {
  id: string;
  client_name: string;
  client_email: string;
  client_wallet: string | null;
  notes: string | null;
};

type Totals = Record<string, { due: number; escrow: number; paid: number }>;

function totalsByCurrency(invoices: RemoteInvoiceDraftRow[]): Totals {
  const out: Totals = {};
  for (const inv of invoices) {
    const cur = inv.currency || "USDC";
    const t = (out[cur] ||= { due: 0, escrow: 0, paid: 0 });
    const amount = Number(inv.amount || 0);
    if (inv.status === "Completed") t.paid += amount;
    else if (inv.status === "In escrow") t.escrow += amount;
    else t.due += amount;
  }
  return out;
}

export function ClientPortalView({ clientId }: { clientId: string }) {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [invoices, setInvoices] = useState<RemoteInvoiceDraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  async function load() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    // Public, read-only lookup of one client and their sent invoices (limited fields).
    const { data } = await supabase.rpc("get_client_portal", { p_client_id: clientId });
    const portal = data as { client: ClientInfo; invoices: RemoteInvoiceDraftRow[] } | null;

    if (!portal?.client) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setClient(portal.client);
    // Drafts are filtered in the database too; this is a second guard.
    setInvoices((portal.invoices || []).filter((inv) => inv.status !== "Draft"));
    setLoading(false);
  }

  if (loading) {
    return (
      <ClientPageShell wide>
        <StatePanel tone="loading" title="Loading your invoices" detail="Fetching everything shared with you." />
      </ClientPageShell>
    );
  }

  if (notFound || !client) {
    return (
      <ClientPageShell wide>
        <StatePanel
          tone="empty"
          title="We couldn't find this page"
          detail="The link may be incomplete or no longer shared. Ask the sender for a fresh link."
        />
      </ClientPageShell>
    );
  }

  const totals = totalsByCurrency(invoices);
  const currencies = Object.keys(totals);
  const from = invoices.find((i) => i.workspace_name)?.workspace_name;
  const open = invoices.filter((i) => i.status !== "In escrow" && i.status !== "Completed");

  return (
    <ClientPageShell wide>
      <div className="mb-8">
        <Eyebrow>{from ? `Invoices from ${from}` : "Your invoices"}</Eyebrow>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,5vw,3rem)] leading-[1] tracking-[-0.04em] text-[#f1f5ef]">{client.client_name}</h1>
        <p className="mt-3 text-[0.95rem] text-[#8d9a92]">
          {open.length > 0
            ? `${open.length} ${open.length === 1 ? "invoice is" : "invoices are"} waiting for payment.`
            : invoices.length > 0
              ? "You're all caught up. Nothing is waiting for payment."
              : "Nothing has been shared with you yet."}
        </p>
      </div>

      {currencies.length > 0 ? (
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Total label="Awaiting payment" totals={totals} pick="due" highlight />
          <Total label="Held in escrow" totals={totals} pick="escrow" />
          <Total label="Paid" totals={totals} pick="paid" />
        </div>
      ) : null}

      <Card className="overflow-hidden">
        <div className="border-b border-white/[0.06] px-6 py-4">
          <h2 className="text-[1rem] font-semibold text-[#f1f5ef]">All invoices</h2>
        </div>
        {invoices.length === 0 ? (
          <p className="px-6 py-10 text-center text-[0.9rem] text-[#8d9a92]">No invoices yet. They'll appear here as soon as they're sent.</p>
        ) : (
          <ul>
            {invoices.map((inv) => {
              const payable = inv.status !== "In escrow" && inv.status !== "Completed";
              const due = formatDate(inv.due_date);
              return (
                <li key={inv.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-white/[0.05] px-6 py-4 last:border-0">
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="truncate text-[0.95rem] text-[#e4ebe4]">{inv.title || "Invoice"}</span>
                      {invoiceStatusPill(inv.status)}
                    </div>
                    <div className="mt-1 text-[0.8rem] text-[#7d8a82]">
                      {due ? `Due ${due}` : `Issued ${formatDate(inv.created_at) ?? ""}`}
                      {inv.reference ? <span className="mono"> · {inv.reference}</span> : null}
                    </div>
                  </div>
                  <div className="num whitespace-nowrap text-[1rem] text-[#f1f5ef]">
                    {formatMoney(Number(inv.amount || 0))} <span className="text-[0.78rem] text-[#8d9a92]">{inv.currency || "USDC"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {payable ? (
                      <Link
                        href={`/pay/${inv.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3.5 text-[0.84rem] font-semibold text-[#08100b] transition hover:brightness-105"
                      >
                        Pay <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                    ) : null}
                    <Link
                      href={`/invoice/${inv.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3.5 text-[0.84rem] text-[#e4ebe4] transition hover:border-white/[0.14]"
                    >
                      {inv.status === "In escrow" ? "Review milestones" : "Details"}
                    </Link>
                    {inv.escrow_address ? (
                      <a
                        href={`${ARC.explorerUrl}/address/${inv.escrow_address}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex size-9 items-center justify-center rounded-[10px] border border-white/[0.08] bg-white/[0.03] text-[#8d9a92] transition hover:text-[var(--accent)]"
                        aria-label={`View escrow for ${inv.title || "invoice"} on Arc explorer`}
                      >
                        <ArrowUpRight className="size-4" aria-hidden />
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </ClientPageShell>
  );
}

function Total({ label, totals, pick, highlight }: { label: string; totals: Totals; pick: "due" | "escrow" | "paid"; highlight?: boolean }) {
  const rows = Object.entries(totals).filter(([, t]) => t[pick] > 0);
  return (
    <Card className="p-5">
      <div className="text-[0.75rem] text-[#7d8a82]">{label}</div>
      {rows.length === 0 ? (
        <div className="num mt-2 text-[1.5rem] leading-none text-[#4c5951]">—</div>
      ) : (
        rows.map(([cur, t]) => (
          <div key={cur} className={`num mt-2 text-[1.5rem] leading-none ${highlight ? "text-[var(--accent)]" : "text-[#f1f5ef]"}`}>
            {formatMoney(t[pick])} <span className="text-[0.8rem] text-[#8d9a92]">{cur}</span>
          </div>
        ))
      )}
    </Card>
  );
}
