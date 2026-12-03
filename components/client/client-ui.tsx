"use client";

import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/client/language-switcher";
import { ARC_LABEL } from "@/lib/arc-network";
import { BrandLockup } from "@/components/brand";
import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, Hash, Loader2, SearchX } from "lucide-react";
import type { RemoteInvoiceDraftRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/* Shared building blocks for the pages clients see: /pay, /invoice and /client. */

// Numbers and dates follow the page language the visitor sees (e.g. 3,000.00 in English,
// 3 000,00 in French). LocaleScope sets it for everything rendered inside it.
let formatLocale: string | undefined;

export function LocaleScope({ locale, children }: { locale: string; children: ReactNode }) {
  formatLocale = locale;
  return <>{children}</>;
}

export function formatMoney(value: number) {
  return value.toLocaleString(formatLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDate(value: string | null | undefined) {
  if (!value) return null;
  // Date-only strings (YYYY-MM-DD) are calendar dates: format them without a timezone shift.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(formatLocale, { dateStyle: "medium" });
}

export function shortAddress(value: string) {
  return value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

type Milestone = { title?: string; amount?: string | number; detail?: string };

export function milestonesOf(invoice: RemoteInvoiceDraftRow): Milestone[] {
  return Array.isArray(invoice.milestones) ? (invoice.milestones as Milestone[]) : [];
}

export function ClientPageShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const t = useTranslations("client.common");
  return (
    <div className="min-h-dvh px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <div className={cn("mx-auto w-full", wide ? "max-w-[960px]" : "max-w-[1040px]")}>
        <header className="mb-8 flex items-center justify-between gap-4 sm:mb-10">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label={t("home")}>
<BrandLockup size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[0.75rem] text-[#a9b8ad] sm:inline-flex">
              <span className="size-1.5 rounded-full bg-[#56d68b]" aria-hidden />
              {ARC_LABEL}
            </span>
          </div>
        </header>
        <div>{children}</div>
        <footer className="mt-12 text-center text-[0.75rem] text-[#7f8c84]">
          {t("footer", { network: ARC_LABEL })}{" "}
          <Link href="/privacy" className="hit-area underline-offset-2 hover:text-[#a9b8ad] hover:underline">
            {t("privacy")}
          </Link>
        </footer>
      </div>
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "rounded-[20px] border border-white/[0.07] bg-[linear-gradient(180deg,rgba(17,28,21,.9),rgba(11,19,14,.9))] shadow-[0_24px_70px_rgba(0,0,0,.28)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Small uppercase label. Pass as="h2" when it titles a section, so screen-reader users can jump to it. */
export function Eyebrow({ children, as: Tag = "div" }: { children: ReactNode; as?: "div" | "h2" }) {
  return <Tag className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#7f8c84]">{children}</Tag>;
}

const pillTones = {
  success: "border-[rgba(86,214,139,.25)] bg-[rgba(86,214,139,.08)] text-[#8fe3a8]",
  info: "border-[rgba(208,251,103,.25)] bg-[rgba(208,251,103,.07)] text-[var(--accent)]",
  neutral: "border-white/[0.08] bg-white/[0.03] text-[#a9b8ad]",
};

export function StatusPill({ tone, children }: { tone: keyof typeof pillTones; children: ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[0.72rem] font-medium", pillTones[tone])}>
      {children}
    </span>
  );
}

function InvoiceStatusPill({ status }: { status: string | null | undefined }) {
  const t = useTranslations("client.status");
  if (status === "Completed") return <StatusPill tone="success">{t("paid")}</StatusPill>;
  if (status === "In escrow") return <StatusPill tone="success">{t("inEscrow")}</StatusPill>;
  return <StatusPill tone="info">{t("awaiting")}</StatusPill>;
}

export function invoiceStatusPill(status: string | null | undefined) {
  return <InvoiceStatusPill status={status} />;
}

export function StatePanel({ tone, title, detail }: { tone: "loading" | "empty"; title: string; detail: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center" role={tone === "loading" ? "status" : undefined}>
      <span className="mb-5 flex size-12 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-[#8d9a92]">
        {tone === "loading" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <SearchX className="size-5" aria-hidden />}
      </span>
      <h1 className="font-display text-[2rem] leading-[1.05] tracking-[-0.03em] text-[#f1f5ef]">{title}</h1>
      <p className="mt-2 text-[0.92rem] leading-7 text-[#8d9a92]">{detail}</p>
    </div>
  );
}

/** The invoice itself: who it's from, who it's for, the work, milestones and total. */
export function InvoiceSummary({ invoice, status }: { invoice: RemoteInvoiceDraftRow; status?: ReactNode }) {
  const t = useTranslations("client.summary");
  const currency = invoice.currency || "USDC";
  const milestones = milestonesOf(invoice);
  const due = formatDate(invoice.due_date);
  const issued = formatDate(invoice.created_at);

  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Eyebrow>{invoice.workspace_name ? t("from", { name: invoice.workspace_name }) : t("invoice")}</Eyebrow>
          <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.5rem)] leading-[1.02] tracking-[-0.03em] text-[#f1f5ef]">
            {invoice.title || t("invoice")}
          </h1>
          {invoice.client_name ? <p className="mt-2 text-[0.9rem] text-[#8d9a92]">{t("billedTo", { name: invoice.client_name })}</p> : null}
        </div>
        {status}
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Meta label={t("total")} className="col-span-2 sm:col-span-1">
          <span className="num text-[1.05rem] text-[#f1f5ef]">
            {formatMoney(invoice.amount || 0)} <span className="text-[0.8rem] text-[#8d9a92]">{currency}</span>
          </span>
        </Meta>
        {due ? (
          <Meta label={t("due")} icon={<CalendarDays />}>
            {due}
          </Meta>
        ) : issued ? (
          <Meta label={t("issued")} icon={<CalendarDays />}>
            {issued}
          </Meta>
        ) : null}
        {invoice.reference ? (
          <Meta label={t("reference")} icon={<Hash />}>
            <span className="mono">{invoice.reference}</span>
          </Meta>
        ) : null}
      </dl>

      {invoice.description ? (
        <div className="mt-6 border-t border-white/[0.06] pt-5">
          <Eyebrow as="h2">{t("scope")}</Eyebrow>
          <p className="mt-2 whitespace-pre-line text-[0.92rem] leading-7 text-[#c3cec6]">{invoice.description}</p>
        </div>
      ) : null}

      <div className="mt-6 border-t border-white/[0.06] pt-5">
        <Eyebrow as="h2">{milestones.length > 0 ? t("milestones") : t("payment")}</Eyebrow>
        <table className="mt-3 w-full text-[0.9rem]">
          <caption className="sr-only">{t("amountsDue")}</caption>
          <tbody>
            {(milestones.length > 0 ? milestones : [{ title: t("fullPayment"), amount: invoice.amount ?? 0 }]).map((m, i) => (
              <tr key={i} className="border-b border-white/[0.05] last:border-0">
                <td className="py-3 pe-4 align-top">
                  <div className="flex gap-3">
                    <span className="num mt-0.5 text-[0.75rem] text-[#7f8c84]">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="text-[#e4ebe4]">{m.title || t("milestoneN", { n: i + 1 })}</div>
                      {m.detail ? <div className="mt-0.5 text-[0.82rem] leading-6 text-[#8d9a92]">{m.detail}</div> : null}
                    </div>
                  </div>
                </td>
                <td className="num whitespace-nowrap py-3 text-end align-top text-[#e4ebe4]">
                  {formatMoney(parseFloat(String(m.amount ?? 0)) || 0)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-4 text-[0.82rem] font-medium uppercase tracking-[0.12em] text-[#8d9a92]">{t("total")}</td>
              <td className="num whitespace-nowrap pt-4 text-end text-[1.15rem] text-[#f1f5ef]">
                {formatMoney(invoice.amount || 0)} <span className="text-[0.8rem] text-[#8d9a92]">{currency}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

function Meta({ label, icon, children, className }: { label: string; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-[12px] border border-white/[0.06] bg-white/[0.02] px-3.5 py-3", className)}>
      <dt className="flex items-center gap-1.5 text-[0.72rem] text-[#7f8c84] [&_svg]:size-3.5">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-[0.9rem] text-[#e4ebe4]">{children}</dd>
    </div>
  );
}
