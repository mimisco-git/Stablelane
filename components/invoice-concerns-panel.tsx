"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Mail, MessageCircleWarning } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";

type ConcernRow = {
  id: string;
  milestone_index: number;
  message: string;
  reply_email: string | null;
  created_at: string;
  resolved_at: string | null;
};

/**
 * Concerns clients raised about delivered milestones on this invoice.
 * Read through row-level security, so only the invoice owner sees them. Hidden when there are none.
 */
export function InvoiceConcernsPanel({ invoiceId, milestoneTitles }: { invoiceId: string; milestoneTitles: string[] }) {
  const [rows, setRows] = useState<ConcernRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("milestone_concerns")
      .select("id, milestone_index, message, reply_email, created_at, resolved_at")
      .eq("invoice_id", invoiceId)
      .order("created_at", { ascending: false });
    setRows((data as ConcernRow[] | null) ?? []);
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(id: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusy(id);
    await supabase.from("milestone_concerns").update({ resolved_at: new Date().toISOString() }).eq("id", id);
    await load();
    setBusy(null);
  }

  if (!rows.length) return null;
  const open = rows.filter((r) => !r.resolved_at).length;

  return (
    <section className="surface border-[rgba(245,179,122,.22)] p-5" aria-labelledby="concerns-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="concerns-heading" className="flex items-center gap-2 text-base font-bold tracking-normal">
          <MessageCircleWarning className="size-4 text-[#f5b37a]" aria-hidden />
          Client concerns
        </h2>
        <span className="text-[0.8rem] text-[#8d9a92]">{open ? `${open} open` : "All resolved"}</span>
      </div>
      <ul className="grid gap-2.5">
        {rows.map((r) => (
          <li key={r.id} className="rounded-[14px] border border-white/[0.07] bg-white/[0.02] px-4 py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[0.8rem] text-[#8d9a92]">
              <span className="font-medium text-[#e4ebe4]">{milestoneTitles[r.milestone_index] || `Milestone ${r.milestone_index + 1}`}</span>
              <time dateTime={r.created_at}>
                {new Date(r.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </time>
            </div>
            <p className="mt-2 whitespace-pre-line text-[0.9rem] leading-7 text-[#d6e2d9]">{r.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {r.reply_email ? (
                <a
                  href={`mailto:${encodeURIComponent(r.reply_email)}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 text-[0.82rem] text-[#e4ebe4] transition hover:border-white/[0.14]"
                >
                  <Mail className="size-3.5" aria-hidden /> Reply to {r.reply_email}
                </a>
              ) : (
                <span className="text-[0.8rem] text-[#7f8c84]">No reply email left.</span>
              )}
              {r.resolved_at ? (
                <span className="ml-auto inline-flex items-center gap-1 text-[0.8rem] text-[#8fe3a8]">
                  <Check className="size-3.5" aria-hidden /> Resolved
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => resolve(r.id)}
                  disabled={busy === r.id}
                  className="ml-auto inline-flex h-9 items-center rounded-[10px] bg-[var(--accent)] px-3 text-[0.82rem] font-semibold text-[#08100b] transition hover:brightness-105 disabled:opacity-60"
                >
                  {busy === r.id ? "Saving…" : "Mark resolved"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
