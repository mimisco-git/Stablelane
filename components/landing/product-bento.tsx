import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Bot, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal, Stagger, StaggerItem } from "@/components/landing/motion";
import { eyebrow, mono, sectionTitle } from "@/components/landing/ui";

type Tag = "Live" | "New" | "Phase 2";

const tagStyle: Record<Tag, string> = {
  Live: "bg-[rgba(86,214,139,0.12)] text-[#56d68b]",
  New: "bg-[rgba(208,251,103,0.12)] text-[#d0fb67]",
  "Phase 2": "border border-white/10 text-[#8b978f]",
};

function Tile({
  href,
  tag,
  name,
  text,
  className,
  children,
}: {
  href: string;
  tag: Tag;
  name: string;
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-white/[0.07] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.01))] transition-[border-color,transform,box-shadow] duration-500 hover:-translate-y-1 hover:border-white/[0.14] hover:shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[80%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(208,251,103,0.1),transparent_70%)] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
      />
      <div className="relative p-7 pb-0 sm:p-8 sm:pb-0">
        <div className="flex items-center justify-between">
          <span className={cn("rounded-full px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.1em]", tagStyle[tag])}>
            {tag}
          </span>
          <ArrowUpRight className="size-4 text-[#7f8c84] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#d0fb67]" />
        </div>
        <h3 className="mt-6 text-[1.3rem] font-semibold tracking-[-0.02em] text-[#eef3ec]">{name}</h3>
        <p className="mt-2 max-w-[28rem] text-[0.9rem] leading-[1.7] text-[#8b978f]">{text}</p>
      </div>
      {/* Visual, faded into the tile at the bottom */}
      <div aria-hidden="true" className="relative mt-8 flex-1 [mask-image:linear-gradient(180deg,#000_55%,transparent)]">{children}</div>
    </Link>
  );
}

const invoices = [
  { id: "INV-2048", client: "Northwind Studio", amount: "12,400.00", status: "In escrow" },
  { id: "INV-2047", client: "Halcyon Labs", amount: "4,800.00", status: "Released" },
  { id: "INV-2046", client: "Meridian & Co", amount: "2,150.00", status: "Sent" },
  { id: "INV-2045", client: "Fieldnote", amount: "7,000.00", status: "Released" },
];

const statusStyle: Record<string, string> = {
  "In escrow": "text-[#d0fb67]",
  Released: "text-[#56d68b]",
  Sent: "text-[#d8c48b]",
};

function InvoiceTable() {
  return (
    <div className="mx-7 rounded-t-[18px] border border-b-0 border-white/[0.07] bg-[rgba(6,12,8,0.7)] sm:mx-8">
      <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-white/[0.06] px-5 py-3 text-[0.66rem] uppercase tracking-[0.14em] text-[#7f8c84] sm:grid-cols-[auto_1fr_auto_auto]">
        <span className="hidden sm:block">Invoice</span>
        <span>Client</span>
        <span className="hidden text-right sm:block">USDC</span>
        <span className="text-right">Status</span>
      </div>
      {invoices.map((inv) => (
        <div
          key={inv.id}
          className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-white/[0.04] px-5 py-3.5 last:border-0 sm:grid-cols-[auto_1fr_auto_auto]"
        >
          <span className={cn(mono, "hidden text-[0.74rem] text-[#7f8c84] sm:block")}>{inv.id}</span>
          <span className="truncate text-[0.84rem] text-[#dfe7dd]">{inv.client}</span>
          <span className={cn(mono, "hidden text-right text-[0.84rem] text-[#dfe7dd] sm:block")}>{inv.amount}</span>
          <span className={cn("text-right text-[0.76rem] font-medium", statusStyle[inv.status])}>{inv.status}</span>
        </div>
      ))}
    </div>
  );
}

function AgentChat() {
  return (
    <div className="mx-7 grid gap-3 sm:mx-8">
      <div className="ml-auto max-w-[85%] rounded-[16px] rounded-br-[4px] bg-white/[0.07] px-4 py-3 text-[0.84rem] leading-6 text-[#e4ebe2]">
        Invoice Halcyon Labs 2,000 USDC for the landing page, two milestones.
      </div>
      <div className="flex gap-2.5">
        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(208,251,103,0.12)] text-[#d0fb67]">
          <Bot className="size-3.5" />
        </span>
        <div className="max-w-[88%] rounded-[16px] rounded-tl-[4px] border border-white/[0.07] bg-[rgba(6,12,8,0.7)] px-4 py-3 text-[0.84rem] leading-6 text-[#cfd8cd]">
          Created <span className={cn(mono, "text-[#eef3ec]")}>INV-2049</span> with two milestones of 1,000 USDC each.
          Payment link is ready to send.
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {["create_invoice", "get_payment_link"].map((t) => (
              <span key={t} className={cn(mono, "flex items-center gap-1 rounded-md bg-white/[0.05] px-2 py-0.5 text-[0.66rem] text-[#8b978f]")}>
                <Sparkles className="size-2.5 text-[#d0fb67]" /> {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PassportMini() {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <div className="mx-7 flex items-center gap-5 rounded-t-[18px] border border-b-0 border-white/[0.07] bg-[rgba(6,12,8,0.7)] p-5 sm:mx-8">
      <div className="relative h-[92px] w-[92px] shrink-0">
        <svg viewBox="0 0 92 92" className="h-full w-full -rotate-90">
          <circle cx="46" cy="46" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6" />
          <circle cx="46" cy="46" r={r} fill="none" stroke="#d0fb67" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * 0.14} />
        </svg>
        <span className={cn(mono, "absolute inset-0 flex items-center justify-center text-[1.5rem] font-medium text-[#f3f7f1]")}>86</span>
      </div>
      <div className="grid gap-1.5">
        <span className="flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#eef3ec]">
          Verified earnings <BadgeCheck className="size-3.5 text-[#d0fb67]" />
        </span>
        {["Invoice volume", "Settlement rate", "Client diversity", "Arc activity"].map((s) => (
          <span key={s} className="flex items-center gap-2 text-[0.74rem] text-[#8b978f]">
            <span className="h-1 w-1 rounded-full bg-[#d0fb67]" />
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function TreasuryMini() {
  const balances = [
    { token: "USDC", amount: "48,210.55", note: "Operating" },
    { token: "EURC", amount: "9,860.00", note: "EU clients" },
    { token: "USYC", amount: "20,000.00", note: "Earning yield" },
  ];
  return (
    <div className="mx-7 rounded-t-[18px] border border-b-0 border-white/[0.07] bg-[rgba(6,12,8,0.7)] p-5 sm:mx-8">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[0.68rem] uppercase tracking-[0.14em] text-[#7f8c84]">Total balance</div>
          <div className={cn(mono, "mt-1 text-[1.6rem] font-medium tracking-[-0.03em] text-[#f3f7f1]")}>$78,070.55</div>
        </div>
        <svg viewBox="0 0 140 44" className="h-11 w-[140px]" aria-hidden="true">
          <defs>
            <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#d0fb67" stopOpacity="0.35" />
              <stop offset="1" stopColor="#d0fb67" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 36 L18 32 L34 34 L52 24 L70 27 L88 17 L106 19 L122 9 L140 6 L140 44 L0 44 Z" fill="url(#spark)" />
          <path d="M0 36 L18 32 L34 34 L52 24 L70 27 L88 17 L106 19 L122 9 L140 6" fill="none" stroke="#d0fb67" strokeWidth="1.6" />
        </svg>
      </div>
      <div className="mt-5 grid gap-px overflow-hidden rounded-[12px] bg-white/[0.05] sm:grid-cols-3">
        {balances.map((b) => (
          <div key={b.token} className="bg-[rgba(8,14,10,0.95)] px-4 py-3">
            <div className={cn(mono, "text-[0.72rem] text-[#d0fb67]")}>{b.token}</div>
            <div className={cn(mono, "mt-1 text-[0.92rem] text-[#eef3ec]")}>{b.amount}</div>
            <div className="text-[0.68rem] text-[#7f8c84]">{b.note}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductBento() {
  return (
    <section id="products" className="mx-auto w-[min(calc(100%-40px),1200px)] py-20 lg:py-28">
      <Reveal className="mx-auto max-w-[44rem] text-center">
        <div className={eyebrow}>Platform</div>
        <h2 className={cn(sectionTitle, "mt-4")}>Four products. One revenue OS.</h2>
      </Reveal>

      {/* Phones and tablets: a swipeable row (next card peeks in). Desktop: the bento grid. */}
      <Stagger className="-mx-5 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:mt-14 lg:grid lg:snap-none lg:grid-cols-12 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
        <StaggerItem className="w-[86%] shrink-0 snap-start sm:w-[62%] lg:w-auto lg:col-span-7">
          <Tile
            href="/app/invoices/new"
            tag="Live"
            name="Invoice Engine"
            text="Client-ready USDC invoices with milestone escrow. Send a link; the client locks funds before work starts."
            className="lg:min-h-[440px]"
          >
            <InvoiceTable />
          </Tile>
        </StaggerItem>
        <StaggerItem className="w-[86%] shrink-0 snap-start sm:w-[62%] lg:w-auto lg:col-span-5">
          <Tile
            href="/app/agent"
            tag="New"
            name="AI Agent"
            text="Describe the job in plain English. The agent creates the invoice, sets milestones and prepares the payment link."
            className="lg:min-h-[440px]"
          >
            <AgentChat />
          </Tile>
        </StaggerItem>
        <StaggerItem className="w-[86%] shrink-0 snap-start sm:w-[62%] lg:w-auto lg:col-span-5">
          <Tile
            href="/app/passport"
            tag="Phase 2"
            name="Revenue Passport"
            text="Settled invoices become verifiable Arc history, scored and portable. Credibility that travels with you."
            className="lg:min-h-[400px]"
          >
            <PassportMini />
          </Tile>
        </StaggerItem>
        <StaggerItem className="w-[86%] shrink-0 snap-start sm:w-[62%] lg:w-auto lg:col-span-7">
          <Tile
            href="/app/treasury-pro"
            tag="New"
            name="Treasury"
            text="USDC, EURC and USYC in one view. Route idle funds to yield, and let clients pay from any CCTP chain."
            className="lg:min-h-[400px]"
          >
            <TreasuryMini />
          </Tile>
        </StaggerItem>
      </Stagger>
    </section>
  );
}
