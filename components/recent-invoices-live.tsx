"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/status-pill";
import { EmptyState } from "@/components/ui-state";
import { fetchRemoteInvoiceDrafts } from "@/lib/supabase-data";
import { readLocalInvoices } from "@/lib/storage";
import type { InvoiceDraft, RemoteInvoiceDraftRow } from "@/lib/types";

type Item = {
  id: string;
  client: string;
  title: string;
  amount: number;
  currency: string;
  status: string;
  source: "workspace" | "browser";
};

function normalizeRemote(row: RemoteInvoiceDraftRow): Item {
  return {
    id: row.id,
    client: row.client_name || "Unnamed client",
    title: row.title || "Untitled invoice",
    amount: Number(row.amount ?? 0),
    currency: row.currency || "USDC",
    status: row.status || "Draft",
    source: "workspace",
  };
}

function normalizeLocal(row: InvoiceDraft): Item {
  return {
    id: row.id,
    client: row.clientName || "Unnamed client",
    title: row.title || "Untitled invoice",
    amount: Number(row.amount || 0),
    currency: row.currency || "USDC",
    status: row.status || "Draft",
    source: "browser",
  };
}

function toneFor(status: string) {
  if (status === "Released" || status === "Completed") return "done" as const;
  if (status === "In escrow" || status === "Partially released") return "live" as const;
  if (status === "Awaiting escrow" || status === "Sent") return "lock" as const;
  return "neutral" as const;
}

export function RecentInvoicesLive() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      const local = readLocalInvoices().slice(0, 6).map(normalizeLocal);
      try {
        const remote = (await fetchRemoteInvoiceDrafts()).slice(0, 6).map(normalizeRemote);
        if (mounted) setItems([...remote, ...local].slice(0, 6));
      } catch {
        if (mounted) setItems(local);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  if (!items.length) {
    return (
      <EmptyState
        title="No invoices yet"
        detail="Create an invoice with milestones, then send the payment link so your client can fund escrow."
        action={
          <Link
            href="/app/invoices/new"
            className="inline-flex h-9 items-center rounded-[10px] bg-[var(--accent)] px-4 text-[0.84rem] font-bold text-[#08100b] transition hover:-translate-y-px"
          >
            Create invoice
          </Link>
        }
      />
    );
  }

  return (
    <div className="-mx-5">
      <div className="hidden grid-cols-[minmax(0,1fr)_auto_120px] gap-4 border-y border-white/[0.05] bg-white/[0.015] px-5 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#5f6d64] md:grid">
        <span>Client</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Status</span>
      </div>
      <ul className="divide-y divide-white/[0.05] border-b border-white/[0.05] md:border-b-0">
        {items.map((invoice) => (
          <li key={invoice.id}>
            <Link
              href={`/app/invoices/${invoice.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 transition hover:bg-white/[0.025] md:grid-cols-[minmax(0,1fr)_auto_120px]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[0.72rem] font-semibold text-[#b9c6bd]">
                  {invoice.client.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.88rem] font-medium text-[#eef3ee]">{invoice.client}</span>
                  <span className="block truncate text-[0.78rem] text-[#7d8a82]">
                    {invoice.title}
                    {invoice.source === "browser" ? " · this browser" : ""}
                  </span>
                </span>
              </div>
              <span className="num text-right text-[0.88rem] text-[#eef3ee]">
                {invoice.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                <span className="ml-1 text-[0.7rem] text-[#6f7d74]">{invoice.currency}</span>
              </span>
              <span className="col-span-2 md:col-span-1 md:justify-self-end">
                <StatusPill label={invoice.status} tone={toneFor(invoice.status)} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
