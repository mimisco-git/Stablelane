"use client";
import { useTranslations } from "next-intl";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { callPublicRpc } from "@/lib/public-rpc";
import type { RemoteInvoiceDraftRow } from "@/lib/types";
import {
  Card,
  ClientPageShell,
  Eyebrow,
  InvoiceSummary,
  StatePanel,
  formatMoney,
  invoiceStatusPill,
} from "@/components/client/client-ui";
import { EscrowReview, type EscrowProgress } from "@/components/client/escrow-review";

type Stage = { label: string; detail: string; done: boolean; current: boolean };

function stagesFor(invoice: RemoteInvoiceDraftRow, chain: EscrowProgress | null, t: (k: string) => string): Stage[] {
  const status = invoice.status;
  const escrow = invoice.escrow_status;
  // The chain is the source of truth once an escrow exists; the database can lag behind releases.
  const funded = Boolean(chain) || escrow === "funded" || escrow === "released" || status === "In escrow" || status === "Completed";
  const settled = chain ? chain.total > 0 && chain.released === chain.total : status === "Completed" || escrow === "released";

  return [
    { label: t("stages.sent"), detail: t("stages.sentDetail"), done: true, current: false },
    { label: t("stages.awaiting"), detail: t("stages.awaitingDetail"), done: funded, current: !funded },
    { label: t("stages.funded"), detail: t("stages.fundedDetail"), done: funded, current: false },
    { label: t("stages.releasing"), detail: t("stages.releasingDetail"), done: settled, current: funded && !settled },
    { label: t("stages.settled"), detail: t("stages.settledDetail"), done: settled, current: false },
  ];
}

export function InvoiceStatusView({ invoiceId }: { invoiceId: string }) {
  const t = useTranslations("client.invoice");
  const tp = useTranslations("client.pay");
  const [invoice, setInvoice] = useState<RemoteInvoiceDraftRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [chain, setChain] = useState<EscrowProgress | null>(null);
  const onProgress = useCallback((p: EscrowProgress) => setChain(p), []);

  useEffect(() => {
    async function load() {
      // Public, read-only lookup of one invoice (limited fields).
      setInvoice(await callPublicRpc<RemoteInvoiceDraftRow>("get_public_invoice", { p_invoice_id: invoiceId }));
      setLoading(false);
    }
    load();
  }, [invoiceId]);

  if (loading) {
    return (
      <ClientPageShell>
        <StatePanel tone="loading" title={t("loadingTitle")} detail={t("loadingDetail")} />
      </ClientPageShell>
    );
  }

  if (!invoice) {
    return (
      <ClientPageShell>
        <StatePanel
          tone="empty"
          title={t("notFoundTitle")}
          detail={t("notFoundDetail")}
        />
      </ClientPageShell>
    );
  }

  const stages = stagesFor(invoice, chain, t);
  const doneCount = stages.filter((s) => s.done).length;
  const paid = invoice.status === "In escrow" || invoice.status === "Completed";

  return (
    <ClientPageShell>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-5">
          {invoice.escrow_address ? (
            <EscrowReview
              invoiceId={invoiceId}
              escrowAddress={invoice.escrow_address}
              currency={invoice.currency || "USDC"}
              senderName={invoice.workspace_name}
              onProgress={onProgress}
            />
          ) : null}
          <InvoiceSummary
            invoice={invoice}
            status={invoiceStatusPill(chain && chain.total > 0 && chain.released === chain.total ? "Completed" : invoice.status)}
          />
        </div>

        <div className="grid gap-5 lg:sticky lg:top-6">
          <Card className="p-6">
            <div className="flex items-baseline justify-between gap-3">
              <Eyebrow>{t("progress")}</Eyebrow>
              <span className="num text-[0.78rem] text-[#8d9a92]">
                {t("progressCount", { done: doneCount, total: stages.length })}
              </span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
              <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-700" style={{ width: `${(doneCount / stages.length) * 100}%` }} />
            </div>
            <ol className="mt-5 grid">
              {stages.map((s, i) => (
                <li key={s.label} aria-current={s.current ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {i < stages.length - 1 ? (
                    <span className={`absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-px ${s.done ? "bg-[rgba(208,251,103,.35)]" : "bg-white/[0.08]"}`} aria-hidden />
                  ) : null}
                  <span
                    className={
                      "relative flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-semibold " +
                      (s.done
                        ? "border-transparent bg-[var(--accent)] text-[#08100b]"
                        : s.current
                          ? "border-[rgba(208,251,103,.5)] bg-[#0c1610] text-[var(--accent)]"
                          : "border-white/[0.1] bg-[#0c1610] text-[#7f8c84]")
                    }
                    aria-hidden
                  >
                    {s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className={`flex flex-wrap items-center gap-2 text-[0.9rem] ${s.done || s.current ? "text-[#e4ebe4]" : "text-[#8d9a92]"}`}>
                      {s.label}
                      {s.current ? (
                        <span aria-hidden="true" className="rounded-full bg-[rgba(208,251,103,.1)] px-2 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                          {t("now")}
                        </span>
                      ) : null}
                      <span className="sr-only">{s.done ? t("stepDone") : s.current ? t("stepCurrent") : ""}</span>
                    </div>
                    <p className="mt-0.5 text-[0.8rem] leading-5 text-[#7f8c84]">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            {!paid ? (
              <Link
                href={`/pay/${invoiceId}`}
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-[14px] bg-[var(--accent)] px-5 text-[0.95rem] font-semibold text-[#08100b] shadow-[0_8px_30px_rgba(208,251,103,.18)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(208,251,103,.6)]"
              >
                {tp("payAmount", { amount: formatMoney(invoice.amount || 0), currency: invoice.currency || "USDC" })}
              </Link>
            ) : null}
          </Card>

        </div>
      </div>
    </ClientPageShell>
  );
}
