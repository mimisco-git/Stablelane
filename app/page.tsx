import { ARC } from "@/lib/arc-network";
import Link from "next/link";
import { BrandLockup } from "@/components/brand";
import { ArrowRight, ArrowUpRight, Check, X } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { ProductBento } from "@/components/landing/product-bento";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/landing/motion";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { body, eyebrow, mono, sectionTitle } from "@/components/landing/ui";
import { cn } from "@/lib/utils";

// ── Content ──────────────────────────────────────────────────────────────────

const marketStats = [
  { value: "$1.5T", label: "Global freelance economy" },
  { value: "60M+", label: "Gig workers in Southeast Asia" },
  { value: "8.78%", label: "Average cross-border payment fee" },
  { value: "$0.01", label: "Stablelane transaction on Arc" },
];

const comparison = [
  { label: "Time to get paid", old: "24–48 hours, batch processed", next: "Under 1 second, final" },
  { label: "Cost per payment", old: "Up to 8.78% lost in fees and FX", next: "About $0.01, paid in USDC" },
  { label: "Client payment risk", old: "Clients can ghost after delivery", next: "Funds locked in escrow before work" },
  { label: "Client sign-off", old: "Approval by email, paid weeks later", next: "One-click approval, or auto-release in 7 days" },
  { label: "Proof of income", old: "Scattered across inboxes and chats", next: "Verifiable on-chain history" },
];

const circleStack = [
  { name: "USDC", desc: "Invoice currency and gas token. Six decimals, no FX exposure." },
  { name: "CCTP V2", desc: "Clients fund Arc escrows from Ethereum, Base or Avalanche in one flow." },
  { name: "Developer Wallets", desc: "Circle DCW powers programmatic wallet creation." },
  { name: "Gateway", desc: "A unified multichain USDC balance for treasury management." },
  { name: "EURC", desc: "Euro-denominated invoicing for European client corridors." },
  { name: "USYC", desc: "Idle treasury earns yield through a tokenized money market fund." },
];

const roadmap = [
  {
    phase: "Milestone 1",
    title: "Market fit validation",
    status: "Active",
    items: ["50 active workspaces on Arc testnet", "100 invoices created and settled", "$10,000 USDC through Arc escrow", "AI agent handling 30% of invoice creation"],
  },
  {
    phase: "Milestone 2",
    title: "Cross-chain expansion",
    status: "Next",
    items: ["Payout splits to collaborators on every release", "CCTP on Arc mainnet for cross-chain escrow funding", "200 workspaces, $50k USDC settled", "Revenue Passport API for third parties"],
  },
  {
    phase: "Milestone 3",
    title: "Infrastructure layer",
    status: "Future",
    items: ["500 workspaces, $100k USDC settled on Arc", "Revenue Passport as a queryable API", "Default settlement layer for Arc's freelance economy", "Corridor launch: Nigeria, Indonesia, Philippines"],
  },
];

const footerLinks = [
  {
    title: "Product",
    links: [
      { label: "Invoices", href: "/app/invoices/new" },
      { label: "AI Agent", href: "/app/agent" },
      { label: "Revenue Passport", href: "/app/passport" },
      { label: "Treasury", href: "/app/treasury-pro" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Arcscan", href: ARC.explorerUrl, external: true },
      ...(ARC.faucetUrl ? [{ label: "USDC faucet", href: ARC.faucetUrl, external: true as const }] : []),
      { label: "ArcLume", href: "https://mimisco-git.github.io/ArcLume/", external: true },
      { label: "GitHub", href: "https://github.com/mimisco-git/Stablelane", external: true },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

const wrap = "mx-auto w-[min(calc(100%-40px),1200px)]";

// ── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <SmoothScroll>
      <div className="overflow-x-clip">
        <SiteNav />

        <main id="main" tabIndex={-1}>
          <Hero />
          <HowItWorks />

          {/* ── The problem ─────────────────────────────────────────── */}
          <section aria-labelledby="problem-title" className="border-y border-white/[0.06] bg-[rgba(4,9,6,0.5)] py-20 lg:py-28">
            <div className={wrap}>
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
                <Reveal>
                  <div className={eyebrow}>The problem</div>
                  <h2 id="problem-title" className={cn(sectionTitle, "mt-4")}>
                    60 million workers. <span className="italic text-[#d0fb67]">No financial rails.</span>
                  </h2>
                  <p className={cn(body, "mt-6 max-w-[28rem]")}>
                    Freelancers do real-time work and wait days to be paid, lose a slice of every invoice to fees, and
                    have nothing to show a bank for years of income. Stablelane fixes the settlement layer.
                  </p>
                </Reveal>

                <Reveal delay={0.1}>
                  <div className="overflow-hidden rounded-[24px] border border-white/[0.07]">
                    <div className="grid grid-cols-[1fr_1fr] bg-white/[0.03] text-[0.7rem] uppercase tracking-[0.16em] sm:grid-cols-[0.9fr_1fr_1fr]">
                      <span className="hidden px-5 py-4 text-[#7f8c84] sm:block" />
                      <span className="px-5 py-4 text-[#7f8c84]">Traditional rails</span>
                      <span className="border-l border-white/[0.06] bg-[rgba(208,251,103,0.04)] px-5 py-4 text-[#d0fb67]">Stablelane on Arc</span>
                    </div>
                    {comparison.map((row) => (
                      <div key={row.label} className="grid grid-cols-[1fr_1fr] border-t border-white/[0.06] sm:grid-cols-[0.9fr_1fr_1fr]">
                        <span className="col-span-2 px-5 pt-4 text-[0.8rem] font-medium text-[#eef3ec] sm:col-span-1 sm:py-5">{row.label}</span>
                        <span className="flex gap-2.5 px-5 py-4 text-[0.82rem] leading-6 text-[#7f8c84] sm:py-5">
                          <X className="mt-1 size-3.5 shrink-0 text-[#7f8c84]" />
                          {row.old}
                        </span>
                        <span className="flex gap-2.5 border-l border-white/[0.06] bg-[rgba(208,251,103,0.03)] px-5 py-4 text-[0.82rem] leading-6 text-[#dfe7dd] sm:py-5">
                          <Check className="mt-1 size-3.5 shrink-0 text-[#d0fb67]" strokeWidth={2.4} />
                          {row.next}
                        </span>
                      </div>
                    ))}
                  </div>
                </Reveal>
              </div>

              <dl className="mt-20 grid grid-cols-2 gap-y-10 border-t border-white/[0.06] pt-12 lg:grid-cols-4">
                {marketStats.map((s, i) => (
                  <div key={s.label} className={cn("border-white/[0.07] px-3 sm:px-6", i % 2 === 1 && "border-l", i === 2 && "lg:border-l")}>
                    <dt className="sr-only">{s.label}</dt>
                    <dd className={cn(mono, "text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium tracking-[-0.04em] text-[#f1f5ef]")}>
                      <CountUp value={s.value} />
                    </dd>
                    <dd aria-hidden="true" className="mt-2 text-[0.8rem] text-[#7f8c84]">
                      {s.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <ProductBento />

          {/* ── Circle stack ────────────────────────────────────────── */}
          <section id="circle" className="border-t border-white/[0.06] py-20 lg:py-28">
            <div className={cn(wrap, "grid grid-cols-1 gap-14 lg:grid-cols-[0.85fr_1.4fr] lg:gap-20")}>
              <Reveal>
                <div className={eyebrow}>Circle developer platform</div>
                <h2 className={cn(sectionTitle, "mt-4")}>Circle at every layer.</h2>
                <p className={cn(body, "mt-6 max-w-[26rem]")}>
                  Circle isn&apos;t a payment rail bolted on. It&apos;s the architecture: USDC as gas, CCTP for cross-chain
                  funding, developer wallets, and USYC for yield.
                </p>
              </Reveal>
              <Stagger className="grid min-w-0 grid-cols-1 overflow-hidden rounded-[24px] border border-white/[0.07] sm:grid-cols-2">
                {circleStack.map((item, i) => (
                  <StaggerItem
                    key={item.name}
                    className={cn(
                      "border-white/[0.06] p-7 transition-colors hover:bg-white/[0.02]",
                      i > 0 && "border-t",
                      i === 1 && "sm:border-t-0",
                      i % 2 === 1 && "sm:border-l",
                    )}
                  >
                    <div className={cn(mono, "text-[0.86rem] text-[#d0fb67]")}>{item.name}</div>
                    <p className="mt-2 text-[0.88rem] leading-[1.7] text-[#8b978f]">{item.desc}</p>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          </section>

          {/* ── Roadmap ─────────────────────────────────────────────── */}
          <section id="milestones" className="border-t border-white/[0.06] py-20 lg:py-28">
            <div className={wrap}>
              <Reveal className="max-w-[40rem]">
                <div className={eyebrow}>Circle Grants Program 2026</div>
                <h2 className={cn(sectionTitle, "mt-4")}>The road to default settlement layer.</h2>
              </Reveal>
              <Stagger role="region" aria-label="Roadmap phases" tabIndex={0} className="relative -mx-5 mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:mt-16 lg:grid lg:snap-none lg:grid-cols-3 lg:gap-10 lg:overflow-visible lg:px-0 lg:pb-0">
                <span aria-hidden="true" className="absolute left-0 right-0 top-[7px] hidden h-px bg-white/[0.08] lg:block" />
                {roadmap.map((m, i) => {
                  const active = i === 0;
                  return (
                    <StaggerItem key={m.phase} className="relative w-[82%] shrink-0 snap-start sm:w-[55%] lg:w-auto">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "relative z-10 block h-[15px] w-[15px] rounded-full border-2",
                          active ? "border-[#d0fb67] bg-[#d0fb67] shadow-[0_0_24px_rgba(208,251,103,0.6)]" : "border-white/20 bg-[#070c09]",
                        )}
                      />
                      <div className="mt-7 flex items-center gap-3">
                        <span className={cn(mono, "text-[0.74rem] text-[#7f8c84]")}>{m.phase}</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[0.64rem] font-semibold uppercase tracking-[0.1em]",
                            active ? "bg-[rgba(208,251,103,0.12)] text-[#d0fb67]" : "border border-white/10 text-[#7f8c84]",
                          )}
                        >
                          {m.status}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-[1.9rem] leading-none tracking-[-0.035em] text-[#f1f5ef]">{m.title}</h3>
                      <ul className="mt-6 grid gap-3">
                        {m.items.map((item) => (
                          <li key={item} className="flex gap-3 text-[0.88rem] leading-6 text-[#8b978f]">
                            <span className={cn("mt-[0.6rem] h-1 w-1 shrink-0 rounded-full", active ? "bg-[#d0fb67]" : "bg-white/25")} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            </div>
          </section>

          {/* ── Final CTA ───────────────────────────────────────────── */}
          <section id="app" className="px-5 pb-16 lg:pb-20">
            <Reveal>
              <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[36px] border border-white/[0.08] bg-[#08100b] px-6 py-16 text-center sm:py-20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(150,220,90,0.18),transparent_70%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-50 [background-image:linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_70%_at_50%_100%,#000,transparent)]"
                />
                <div className="relative">
                  <h2 className="mx-auto max-w-[14ch] font-display text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.95] tracking-[-0.05em] text-[#f3f7f1]">
                    Get paid the moment work is <span className="italic text-[#d0fb67]">approved.</span>
                  </h2>
                  <p className={cn(body, "mx-auto mt-6 max-w-[30rem]")}>
                    Create a workspace and run your first invoice through Arc escrow in under five minutes.
                    {ARC.isTestnet ? " Testnet, so no real funds needed." : ""}
                  </p>
                  <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Button asChild size="lg">
                      <Link href="/app">
                        Open workspace
                        <ArrowRight className="transition-transform group-hover/button:translate-x-1" />
                      </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline">
                      {ARC.faucetUrl ? (
                        <a href={ARC.faucetUrl} target="_blank" rel="noopener noreferrer">
                          Get testnet USDC
                          <ArrowUpRight />
                        </a>
                      ) : (
                        <Link href="#how">See how it works</Link>
                      )}
                    </Button>
                  </div>
                  <p className="mt-8 text-[0.74rem] text-[#7f8c84]">* 0% platform fee for the first 12 months.</p>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* ── Footer ────────────────────────────────────────────────── */}
        <footer className="border-t border-white/[0.06]">
          <div className={cn(wrap, "grid grid-cols-2 gap-x-8 gap-y-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]")}>
            <div className="col-span-2 md:col-span-1">
              <BrandLockup size={30} />
              <p className="mt-3 max-w-[18rem] text-[0.84rem] leading-6 text-[#7f8c84]">
                The settlement infrastructure for the global freelance economy.
              </p>
            </div>
            {footerLinks.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#7f8c84]">{col.title}</div>
                <ul className="mt-4 grid gap-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {"external" in l && l.external ? (
                        <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-[0.86rem] text-[#a9b4ad] transition-colors hover:text-[#eef3ec]">
                          {l.label}
                          <ArrowUpRight className="size-3 opacity-50" />
                        </a>
                      ) : (
                        <Link href={l.href} className="inline-flex min-h-8 items-center text-[0.86rem] text-[#a9b4ad] transition-colors hover:text-[#eef3ec]">
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className={cn(wrap, "flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] py-7 text-[0.76rem] text-[#7f8c84] sm:flex-row")}>
            <span>© 2026 Stablelane</span>
            <span>Built on Arc · Powered by Circle</span>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
