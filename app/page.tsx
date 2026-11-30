import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bot,
  Braces,
  CircleDollarSign,
  Clock,
  FileX2,
  Landmark,
  Percent,
  Receipt,
  ShieldAlert,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Hero } from "@/components/landing/hero";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/landing/motion";
import { SettlementFlow } from "@/components/landing/settlement-flow";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { Ticker } from "@/components/landing/ticker";

// ── Data ─────────────────────────────────────────────────────────────────────

const marketStats = [
  { value: "$1.5T", label: "Global freelance economy" },
  { value: "60M+", label: "Gig workers in Southeast Asia alone" },
  { value: "8.78%", label: "Avg cross-border payment fee today" },
  { value: "$0.01", label: "Stablelane tx cost on Arc" },
];

const problems: { icon: LucideIcon; pain: string; detail: string }[] = [
  { icon: Clock, pain: "Payment delays", detail: "Freelancers wait 24-48 hours for batch-processed payouts. The work is real-time. The payment is not." },
  { icon: Percent, pain: "Cross-border fees", detail: "Up to 8.78% lost on international payments before it reaches the worker. Compounding across every invoice." },
  { icon: FileX2, pain: "No financial history", detail: "Years of completed work lives in inboxes and chat threads. Invisible to banks, credit systems, and future clients." },
  { icon: ShieldAlert, pain: "Client payment risk", detail: "Clients can ghost after delivery. There is no escrow layer. No protection. No recourse." },
];

const circleIntegrations = [
  { name: "USDC", desc: "Native invoice + gas token. 6 decimals. Zero FX exposure." },
  { name: "CCTP V2", desc: "Fund Arc escrows from Ethereum, Base, Avalanche in one flow." },
  { name: "Developer Wallets", desc: "Circle DCW powers autonomous wallet creation in Wallet Lab." },
  { name: "Gateway", desc: "Unified multichain USDC balance layer for treasury management." },
  { name: "EURC", desc: "Euro-denominated invoicing for European client corridors." },
  { name: "USYC", desc: "Idle treasury yield via Circle's tokenized money market fund." },
];

type Product = {
  id: string;
  icon: LucideIcon;
  name: string;
  tagline: string;
  desc: string;
  metrics: { v: string; l: string }[];
  link: string;
  tag: "Live" | "New" | "Phase 2";
};

const products: Product[] = [
  {
    id: "01",
    icon: Receipt,
    name: "Invoice Engine",
    tagline: "USDC invoicing with milestone escrow",
    desc: "Create client-ready invoices, define milestone release logic, and send payment links that land on Arc testnet. Client locks funds before work starts.",
    metrics: [{ v: "<1s", l: "settlement" }, { v: "USDC", l: "gas token" }, { v: "0%*", l: "platform fee" }],
    link: "/app/invoices/new",
    tag: "Live",
  },
  {
    id: "02",
    icon: Bot,
    name: "AI Agent",
    tagline: "Autonomous invoice + escrow management",
    desc: "Natural language interface powered by Claude Haiku. Creates real invoices, queries live workspace data, generates payment links. Agentic loop with up to 5 tool calls per request.",
    metrics: [{ v: "5", l: "tools" }, { v: "Real DB", l: "writes" }, { v: "Claude", l: "Haiku 4.5" }],
    link: "/app/agent",
    tag: "New",
  },
  {
    id: "03",
    icon: BadgeCheck,
    name: "Revenue Passport",
    tagline: "On-chain business credibility layer",
    desc: "Every settled invoice becomes verifiable Arc history. Scored across invoice volume, escrow settlement, client diversity, and on-chain Arc activity. Portable. Permanent.",
    metrics: [{ v: "100pt", l: "max score" }, { v: "4", l: "signal categories" }, { v: "Arc", l: "verified" }],
    link: "/app/passport",
    tag: "Phase 2",
  },
  {
    id: "04",
    icon: Landmark,
    name: "Treasury",
    tagline: "USDC, EURC, USYC in one view",
    desc: "Live token balances on Arc testnet. USYC yield routing for idle funds. CCTP multichain funding so clients can pay from any supported chain.",
    metrics: [{ v: "3", l: "tokens" }, { v: "CCTP", l: "cross-chain" }, { v: "USYC", l: "yield" }],
    link: "/app/treasury-pro",
    tag: "New",
  },
];

const milestones = [
  {
    phase: "Milestone 1",
    title: "Market fit validation",
    items: [
      "50 active workspaces on Arc testnet",
      "100 invoices created and settled",
      "$10,000 USDC through Arc escrow",
      "AI agent handling 30% of invoice creation",
    ],
    status: "current",
  },
  {
    phase: "Milestone 2",
    title: "Cross-chain expansion",
    items: [
      "CCTP live on Arc mainnet for cross-chain escrow funding",
      "200 workspaces, $50k USDC settled",
      "Revenue Passport API open for third-party integration",
      "Mobile-responsive pay page with wallet connect",
    ],
    status: "next",
  },
  {
    phase: "Milestone 3",
    title: "Infrastructure layer",
    items: [
      "500 workspaces, $100k USDC settled through Arc",
      "Revenue Passport as queryable API for other Arc apps",
      "Stablelane as the default settlement layer for Arc freelance economy",
      "Strategic corridor launch: Nigeria, Indonesia, Philippines",
    ],
    status: "future",
  },
] as const;

const arcAdvantages: { icon: LucideIcon; title: string; detail: string }[] = [
  { icon: Zap, title: "Sub-second finality", detail: "Deterministic settlement. Every milestone release is final the moment it executes on Arc." },
  { icon: CircleDollarSign, title: "USDC as gas", detail: "No ETH needed. Fees are paid in USDC. Cost is legible inside any business workflow." },
  { icon: ArrowLeftRight, title: "CCTP multichain", detail: "Clients fund escrow from Ethereum, Base, or Avalanche. USDC burns on source, mints on Arc." },
  { icon: Braces, title: "EVM compatible", detail: "Deploy with Hardhat, Foundry, or viem. MilestoneEscrowFactory is already live on Arc testnet." },
];

const container = "mx-auto w-[min(calc(100%-36px),1280px)]";
const eyebrow = "text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-[var(--muted-2)]";

const tagVariant = { Live: "live", New: "default", "Phase 2": "outline" } as const;

// ── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <SmoothScroll>
      <div className="overflow-x-clip">
        <Ticker />
        <SiteNav />

        <main>
          <Hero />

          {/* ── MARKET STATS ─────────────────────────────────────────── */}
          <section aria-label="Market" className="border-y border-white/6 bg-[rgba(7,16,11,.6)] py-12">
            <div className={container}>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-white/6 lg:grid-cols-4">
                {marketStats.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse justify-end bg-background px-5 py-8 text-center sm:px-8">
                    <dt className="text-[0.72rem] uppercase tracking-[0.06em] text-muted-foreground sm:text-[0.78rem]">{s.label}</dt>
                    <dd className="mb-2 font-display text-[2.4rem] leading-none tracking-[-0.06em] text-primary sm:text-[3rem]">
                      <CountUp value={s.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* ── THE PROBLEM ──────────────────────────────────────────── */}
          <section className={`${container} py-24`}>
            <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
              <div>
                <Reveal>
                  <div className={`${eyebrow} mb-4`}>The problem</div>
                  <h2 className="mb-8 font-display text-[clamp(2.4rem,4vw,3.6rem)] leading-[0.95] tracking-[-0.05em]">
                    60 million workers.
                    <br />
                    <span className="text-primary">Zero financial infrastructure.</span>
                  </h2>
                </Reveal>
                <Stagger className="grid gap-4">
                  {problems.map(({ icon: Icon, pain, detail }) => (
                    <StaggerItem key={pain}>
                      <div className="group flex gap-5 rounded-[20px] border border-white/7 bg-white/[0.02] p-5 transition-colors hover:border-white/12 hover:bg-white/[0.035]">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-white/8 bg-white/[0.03] text-[var(--muted-2)] transition-colors group-hover:text-primary">
                          <Icon className="size-[18px]" strokeWidth={1.7} />
                        </span>
                        <div>
                          <div className="mb-1 text-[0.92rem] font-bold">{pain}</div>
                          <div className="text-[0.83rem] leading-6 text-muted-foreground">{detail}</div>
                        </div>
                      </div>
                    </StaggerItem>
                  ))}
                </Stagger>
              </div>

              <Reveal delay={0.1}>
                <Card className="p-6 sm:p-8">
                  <div className="mb-2 text-[0.72rem] font-extrabold uppercase tracking-[0.12em] text-primary">The Stablelane answer</div>
                  <h3 className="mb-6 font-display text-[2.2rem] leading-none tracking-[-0.04em]">
                    One flow. From invoice to settled USDC.
                  </h3>
                  <SettlementFlow />
                </Card>
              </Reveal>
            </div>
          </section>

          {/* ── PRODUCTS ─────────────────────────────────────────────── */}
          <section id="products" className={`${container} pb-24`}>
            <Reveal className="mb-12 text-center">
              <div className={`${eyebrow} mb-3`}>Platform</div>
              <h2 className="font-display text-[clamp(2.4rem,4vw,3.8rem)] leading-[0.95] tracking-[-0.05em]">Four products. One OS.</h2>
            </Reveal>
            <Stagger className="grid gap-5 lg:grid-cols-2">
              {products.map((p) => (
                <StaggerItem key={p.id}>
                  <Link
                    href={p.link}
                    className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[rgba(201,255,96,.3)] hover:shadow-[0_24px_80px_rgba(0,0,0,.45)] sm:p-8"
                  >
                    {/* Hover glow */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(201,255,96,.12),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <div className="mb-6 flex items-start justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[rgba(201,255,96,.18)] bg-[rgba(201,255,96,.06)] text-primary">
                        <p.icon className="size-[22px]" strokeWidth={1.6} />
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-[1.6rem] leading-none text-[var(--muted-2)]">{p.id}</span>
                        <Badge variant={tagVariant[p.tag]}>{p.tag}</Badge>
                      </div>
                    </div>
                    <h3 className="mb-1 text-[1.2rem] font-bold">{p.name}</h3>
                    <div className="mb-3 text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-primary">{p.tagline}</div>
                    <p className="mb-6 text-[0.86rem] leading-6 text-muted-foreground">{p.desc}</p>
                    <div className="mt-auto flex flex-wrap gap-3">
                      {p.metrics.map((m) => (
                        <div key={m.l} className="rounded-[12px] bg-white/[0.04] px-3 py-2 text-center">
                          <div className="text-[0.92rem] font-bold text-primary">{m.v}</div>
                          <div className="text-[0.66rem] uppercase tracking-[0.06em] text-muted-foreground">{m.l}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 flex items-center gap-2 text-[0.82rem] font-semibold text-muted-foreground transition-colors group-hover:text-primary">
                      Open
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </section>

          {/* ── CIRCLE STACK ─────────────────────────────────────────── */}
          <section id="circle" className={`${container} pb-24`}>
            <Reveal>
              <div className="overflow-hidden rounded-[32px] border border-[var(--line)] bg-[linear-gradient(135deg,rgba(14,25,18,.98),rgba(8,16,11,.95))]">
                <div className="grid lg:grid-cols-[400px_1fr]">
                  <div className="border-b border-white/8 p-7 sm:p-10 lg:border-b-0 lg:border-r">
                    <div className={`${eyebrow} mb-4`}>Circle Developer Platform</div>
                    <h2 className="mb-4 font-display text-[2.6rem] leading-[0.95] tracking-[-0.05em]">
                      Circle products at every layer.
                    </h2>
                    <p className="mb-6 text-[0.88rem] leading-7 text-muted-foreground">
                      Stablelane doesn&apos;t use Circle as a payment rail. Circle is the architecture. USDC as gas. CCTP
                      for cross-chain. DCW for wallet infrastructure. USYC for yield.
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {["USDC", "CCTP", "DCW", "EURC", "USYC", "Gateway"].map((p) => (
                        <div
                          key={p}
                          className="rounded-[14px] border border-[rgba(201,255,96,.15)] bg-[rgba(201,255,96,.05)] px-2 py-2 text-center text-[0.78rem] font-bold text-primary transition-colors hover:bg-[rgba(201,255,96,.1)]"
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                  <Stagger className="grid gap-5 p-7 sm:p-10">
                    {circleIntegrations.map((item, i) => (
                      <StaggerItem key={item.name}>
                        <div className="flex items-start gap-4">
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(201,255,96,.1)] text-[0.68rem] font-bold text-primary">
                            {String(i + 1).padStart(2, "0")}
                          </div>
                          <div>
                            <div className="mb-0.5 text-[0.88rem] font-bold text-primary">{item.name}</div>
                            <div className="text-[0.82rem] leading-6 text-muted-foreground">{item.desc}</div>
                          </div>
                        </div>
                      </StaggerItem>
                    ))}
                  </Stagger>
                </div>
              </div>
            </Reveal>
          </section>

          {/* ── GRANT MILESTONES ─────────────────────────────────────── */}
          <section id="milestones" className={`${container} pb-24`}>
            <Reveal className="mb-12 text-center">
              <div className={`${eyebrow} mb-3`}>Circle Grants Program 2026</div>
              <h2 className="font-display text-[clamp(2.4rem,4vw,3.8rem)] leading-[0.95] tracking-[-0.05em]">Three milestones. One vision.</h2>
            </Reveal>
            <Stagger className="grid gap-5 lg:grid-cols-3">
              {milestones.map((m) => {
                const current = m.status === "current";
                return (
                  <StaggerItem key={m.phase}>
                    <div
                      className={`h-full rounded-[24px] border p-7 ${
                        current ? "border-[rgba(201,255,96,.3)] bg-[rgba(201,255,96,.04)]" : "border-[var(--line)] bg-card"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[0.72rem] font-extrabold uppercase tracking-[0.1em] text-[var(--muted-2)]">{m.phase}</span>
                        {current ? (
                          <Badge>Active</Badge>
                        ) : (
                          <Badge variant="outline">{m.status === "next" ? "Next" : "Future"}</Badge>
                        )}
                      </div>
                      <h3 className="mb-5 font-display text-[1.6rem] tracking-[-0.04em]">{m.title}</h3>
                      <ul className="grid gap-2.5">
                        {m.items.map((item) => (
                          <li key={item} className="flex items-start gap-3 text-[0.83rem] text-muted-foreground">
                            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${current ? "bg-primary" : "bg-white/20"}`} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </section>

          {/* ── ARC ADVANTAGE ────────────────────────────────────────── */}
          <section aria-label="Why Arc" className={`${container} pb-24`}>
            <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {arcAdvantages.map(({ icon: Icon, title, detail }) => (
                <StaggerItem key={title}>
                  <div className="group h-full rounded-[24px] border border-[var(--line)] bg-card p-6 transition-colors hover:border-[rgba(201,255,96,.25)]">
                    <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-[13px] bg-[rgba(201,255,96,.08)] text-primary transition-transform duration-300 group-hover:scale-110">
                      <Icon className="size-5" strokeWidth={1.7} />
                    </span>
                    <h3 className="mb-2 text-[0.96rem] font-bold">{title}</h3>
                    <p className="text-[0.82rem] leading-6 text-muted-foreground">{detail}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </section>

          {/* ── FINAL CTA ────────────────────────────────────────────── */}
          <section id="app" className={`${container} pb-10`}>
            <Reveal>
              <div className="relative overflow-hidden rounded-[36px] border border-[rgba(201,255,96,.2)] bg-[linear-gradient(135deg,rgba(10,20,14,0.99)_0%,rgba(6,12,9,0.97)_100%)] px-6 py-14 text-center sm:p-16">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[400px] w-[600px] rounded-full bg-[radial-gradient(ellipse,rgba(201,255,96,0.08)_0%,transparent_70%)]" />
                </div>
                <div className="relative">
                  <Badge variant="soft" size="default" className="mb-5">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
                    Live on Arc Testnet
                  </Badge>
                  <h2 className="mb-4 font-display text-[clamp(2.6rem,5vw,5rem)] leading-[0.92] tracking-[-0.06em]">
                    Ready to use.
                    <br />
                    Right now.
                  </h2>
                  <p className="mx-auto mb-10 max-w-[440px] text-[0.95rem] leading-7 text-muted-foreground">
                    Sign in, create your workspace, and run your first invoice through Arc escrow in under 5 minutes. No
                    real funds needed.
                  </p>
                  <div className="flex flex-col items-center gap-6">
                    <Button asChild size="xl">
                      <Link href="/app">
                        Open workspace
                        <ArrowRight className="transition-transform group-hover/button:translate-x-1" />
                      </Link>
                    </Button>
                    <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.78rem] text-muted-foreground">
                      {["Free to use", "No real funds", "Arc testnet"].map((t) => (
                        <li key={t} className="flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {t}
                        </li>
                      ))}
                    </ul>
                    <p className="text-[0.72rem] text-[var(--muted-2)]">* 0% platform fee for the first 12 months.</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* ── FOOTER ───────────────────────────────────────────────────── */}
        <footer className={`${container} border-t border-white/7 py-10`}>
          <div className="flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
            <div>
              <div className="mb-1 text-[0.88rem] font-bold">
                Stablelane<span className="text-primary">.</span>
              </div>
              <div className="text-[0.72rem] text-[var(--muted-2)]">The settlement infrastructure for the global freelance economy.</div>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[0.78rem] text-muted-foreground">
              <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy</Link>
              <Link href="/terms" className="transition-colors hover:text-foreground">Terms</Link>
              {[
                { label: "Arcscan", href: "https://testnet.arcscan.app" },
                { label: "Faucet", href: "https://faucet.circle.com" },
                { label: "ArcLume", href: "https://mimisco-git.github.io/ArcLume/" },
                { label: "GitHub", href: "https://github.com/mimisco-git/Stablelane" },
              ].map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 transition-colors hover:text-foreground"
                >
                  {l.label}
                  <ArrowUpRight className="size-3 opacity-60" />
                </a>
              ))}
            </nav>
            <div className="text-[0.72rem] text-[var(--muted-2)]">Built on Arc · Powered by Circle</div>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
