"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Section } from "@/components/app/section";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { RemoteInvoiceDraftRow } from "@/lib/types";

export function ReleaseQueue() {
  const [items, setItems] = useState<RemoteInvoiceDraftRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setLoading(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data } = await supabase
      .from("invoice_drafts")
      .select("id,title,client_name,amount,currency,escrow_status,escrow_address,milestones")
      .eq("owner_id", user.id)
      .eq("escrow_status", "funded")
      .order("updated_at", { ascending: false })
      .limit(5);

    setItems((data || []) as RemoteInvoiceDraftRow[]);
    setLoading(false);
  }

  return (
    <Section title="Release queue" note="Funded escrows waiting on your approval." href="/app/escrows" linkLabel="Escrows">
      {loading ? (
        <div className="grid gap-2">
          {[0, 1].map((k) => (
            <div key={k} className="h-14 animate-pulse rounded-[12px] bg-white/[0.035]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex items-center gap-3 rounded-[14px] border border-dashed border-white/[0.09] px-4 py-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03]">
            <ShieldCheck className="size-4 text-[#6f7d74]" strokeWidth={1.75} />
          </span>
          <p className="text-[0.82rem] leading-5 text-[#8d9a92]">
            Nothing to release. Funded milestones appear here the moment a client locks USDC.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => {
            const milestoneCount = Array.isArray(item.milestones) ? item.milestones.length : 0;
            return (
              <li key={item.id}>
                <Link
                  href={`/app/invoices/${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-[rgba(208,251,103,.14)] bg-[rgba(208,251,103,.035)] px-3.5 py-3 transition hover:bg-[rgba(208,251,103,.06)]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[0.86rem] font-medium text-[#eef3ee]">{item.title}</span>
                    <span className="block truncate text-[0.76rem] text-[#7d8a82]">
                      {item.client_name} · {milestoneCount} milestone{milestoneCount !== 1 ? "s" : ""}
                    </span>
                  </span>
                  <span className="num shrink-0 text-[0.86rem] text-[var(--accent)]">
                    {Number(item.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    <span className="ml-1 text-[0.68rem] text-[#8fae6a]">{item.currency}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
