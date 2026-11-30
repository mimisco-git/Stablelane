"use client";

import React, { useEffect, useState } from "react";
import { fetchDashboardStatsDetailed } from "@/lib/supabase-data";
import Link from "next/link";

export function DashboardLiveStats() {
  const [stats, setStats] = useState<{
    workspaceName: string;
    draftCount: number;
    inEscrow: number;
    pendingReleases: number;
    defaultCurrency: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchDashboardStatsDetailed().then((data) => {
      if (mounted && data) {
        setStats({
          workspaceName: data.workspaceName,
          draftCount: data.draftCount,
          inEscrow: data.inEscrow,
          pendingReleases: data.pendingReleases,
          defaultCurrency: data.defaultCurrency,
        });
      }
    });
    return () => { mounted = false; };
  }, []);

  if (!stats) return null;

  const cta = (href: string, label: string, primary = false) => (
    <Link
      href={href}
      className={
        primary
          ? "inline-flex h-8 shrink-0 items-center rounded-[10px] bg-[var(--accent)] px-3.5 text-[0.8rem] font-bold text-[#08100b] transition hover:-translate-y-px"
          : "inline-flex h-8 shrink-0 items-center rounded-[10px] border border-[rgba(208,251,103,.22)] px-3.5 text-[0.8rem] font-semibold text-[var(--accent)] transition hover:bg-[rgba(208,251,103,.08)]"
      }
    >
      {label}
    </Link>
  );

  const box = (highlight: boolean, body: React.ReactNode, action?: React.ReactNode) => (
    <div
      className={
        "flex flex-wrap items-center justify-between gap-3 rounded-[14px] border px-4 py-3 " +
        (highlight
          ? "border-[rgba(208,251,103,.16)] bg-[rgba(208,251,103,.045)]"
          : "border-white/[0.07] bg-white/[0.02]")
      }
    >
      <p className="flex items-center gap-2.5 text-[0.84rem] leading-6 text-[#a9b8ad]">
        <span className={"size-1.5 shrink-0 rounded-full " + (highlight ? "bg-[var(--accent)]" : "bg-[#6f7d74]")} />
        <span>{body}</span>
      </p>
      {action}
    </div>
  );

  if (stats.pendingReleases > 0) {
    return box(
      true,
      <>
        <strong className="font-semibold text-[var(--accent)]">
          {stats.pendingReleases} escrow{stats.pendingReleases > 1 ? "s" : ""}
        </strong>{" "}
        funded and waiting for your milestone approval.
      </>,
      cta("/app/escrows", "Review escrows"),
    );
  }

  if (stats.inEscrow > 0) {
    return box(
      true,
      <>
        <strong className="font-semibold text-[#eef3ee]">{stats.workspaceName}</strong> has{" "}
        <strong className="num font-medium text-[var(--accent)]">
          {stats.inEscrow.toLocaleString()} {stats.defaultCurrency}
        </strong>{" "}
        locked in active escrows.
      </>,
    );
  }

  if (stats.draftCount > 0) {
    return box(
      false,
      <>
        <strong className="font-semibold text-[#eef3ee]">{stats.draftCount}</strong> invoice{" "}
        {stats.draftCount === 1 ? "draft" : "drafts"} saved. Send the payment link so clients can fund escrow.
      </>,
      cta("/app/invoices", "Open invoices"),
    );
  }

  return box(
    false,
    <>
      Welcome to <strong className="font-semibold text-[#eef3ee]">{stats.workspaceName}</strong>. Create your first
      invoice to get paid in USDC.
    </>,
    cta("/app/invoices/new", "Create invoice", true),
  );
}
