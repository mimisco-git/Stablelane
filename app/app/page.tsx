import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  FileText,
  Landmark,
  LockKeyhole,
  Plus,
  Send,
  ShieldCheck,
  Split,
  Zap,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { OverviewDraftNotice } from "@/components/overview-draft-notice";
import { OnboardingChecklist } from "@/components/onboarding-checklist";
import { OverdueBanner } from "@/components/overdue-banner";
import { DashboardLiveStats } from "@/components/dashboard-live-stats";
import { DashboardMetricCards } from "@/components/dashboard-metric-cards";
import { RecentInvoicesLive } from "@/components/recent-invoices-live";
import { WalletConnectPanel } from "@/components/wallet-connect-panel";
import { ReleaseQueue } from "@/components/release-queue";
import { PrimaryLink, Section, SecondaryLink } from "@/components/app/section";

const quickActions = [
  { label: "Escrow Mini", sub: "One-off escrow in a minute", href: "/app/escrow-mini", icon: Zap },
  { label: "Treasury", sub: "Balances across wallets", href: "/app/treasury-pro", icon: Landmark },
  { label: "Payout splits", sub: "Route revenue to collaborators", href: "/app/payouts", icon: Split },
  { label: "Revenue Passport", sub: "Your on-chain track record", href: "/app/passport", icon: BadgeCheck },
];

const flow = [
  { title: "Invoice", detail: "Milestones and USDC amount", icon: FileText },
  { title: "Send link", detail: "Client opens /pay/ link", icon: Send },
  { title: "Escrow funded", detail: "USDC locked on Arc", icon: LockKeyhole },
  { title: "Release", detail: "Approve, settles in <1s", icon: ShieldCheck },
];

export default function AppOverviewPage() {
  return (
    <DashboardShell
      title="Overview"
      description="Everything from invoice to settled USDC, in one view."
      badge="Revenue command center"
      actions={
        <>
          <SecondaryLink href="/app/escrows">
            <ShieldCheck />
            Escrows
          </SecondaryLink>
          <PrimaryLink href="/app/invoices/new">
            <Plus strokeWidth={2.5} />
            New invoice
          </PrimaryLink>
        </>
      }
    >
      <div className="grid gap-3 empty:hidden">
        <OverviewDraftNotice />
        <OverdueBanner />
        <DashboardLiveStats />
      </div>

      <DashboardMetricCards />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
        <Section
          title="Recent invoices"
          note="Funding status and release readiness at a glance."
          href="/app/invoices"
        >
          <RecentInvoicesLive />
        </Section>

        <div className="grid content-start gap-5">
          <ReleaseQueue />

          <Section title="Shortcuts" bodyClassName="px-2 pb-2">
            <ul className="grid">
              {quickActions.map(({ label, sub, href, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition hover:bg-white/[0.035]"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.07] bg-white/[0.03]">
                      <Icon className="size-4 text-[#9aab9f] transition group-hover:text-[var(--accent)]" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.86rem] font-medium text-[#eef3ee]">{label}</span>
                      <span className="block truncate text-[0.76rem] text-[#7f8c84]">{sub}</span>
                    </span>
                    <ArrowRight className="size-4 text-[#7f8c84] transition group-hover:translate-x-0.5 group-hover:text-[#9aab9f]" />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <OnboardingChecklist />

      <Section title="How money moves" note="Every invoice follows the same four steps on Arc.">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {flow.map(({ title, detail, icon: Icon }, i) => (
            <li key={title} className="surface-inset relative flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[rgba(208,251,103,.18)] bg-[rgba(208,251,103,.06)]">
                <Icon className="size-[18px] text-[var(--accent)]" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                <span className="num block text-[0.66rem] text-[#7f8c84]">0{i + 1}</span>
                <span className="block text-[0.88rem] font-medium text-[#eef3ee]">{title}</span>
                <span className="block text-[0.76rem] text-[#7f8c84]">{detail}</span>
              </span>
              {i < flow.length - 1 ? (
                <ArrowRight className="absolute -right-[13px] top-1/2 z-10 hidden size-4 -translate-y-1/2 rounded-full bg-[#0a120d] text-[#7f8c84] lg:block" />
              ) : null}
            </li>
          ))}
        </ol>
      </Section>

      <WalletConnectPanel />
    </DashboardShell>
  );
}
