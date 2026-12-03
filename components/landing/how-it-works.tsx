"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, BadgeCheck, Check, Link2, LockKeyhole, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_OUT, Reveal } from "@/components/landing/motion";
import { body, eyebrow, mono, panel, sectionTitle } from "@/components/landing/ui";

const steps = [
  {
    n: "01",
    title: "Send a USDC invoice",
    text: "Set the amount, break the work into milestones, and send your client a payment link. No bank details, no FX conversion, no waiting for a wire.",
  },
  {
    n: "02",
    title: "Client funds escrow first",
    text: "Before work starts, the client locks the full amount in a milestone escrow contract on Arc. You can see the money is there. They can see it's protected.",
  },
  {
    n: "03",
    title: "Approve and release",
    text: "Your client approves each milestone in one click and it lands in your wallet in under a second. If they don't respond, it releases automatically after 7 days.",
  },
  {
    n: "04",
    title: "Build your Revenue Passport",
    text: "Every settled invoice becomes verifiable on-chain history. Volume, settlement rate and client diversity add up to a portable score you can show anyone.",
  },
];

// ── Step visuals ─────────────────────────────────────────────────────────────

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-white/[0.05] py-3 last:border-0">
      <span className="text-[0.8rem] text-[#7f8c84]">{label}</span>
      <span className={cn("text-[0.84rem]", strong ? "font-semibold text-[#eef3ec]" : "text-[#cfd8cd]")}>{value}</span>
    </div>
  );
}

function InvoiceVisual() {
  return (
    <div className={cn(panel, "p-6")}>
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[0.95rem] font-semibold text-[#eef3ec]">New invoice</span>
        <span className={cn(mono, "rounded-full bg-white/[0.05] px-2.5 py-1 text-[0.68rem] text-[#8b978f]")}>Draft</span>
      </div>
      <Row label="Client" value="Northwind Studio" />
      <Row label="Project" value="Brand identity system" />
      <Row label="Amount" value="12,400.00 USDC" strong />
      <Row label="Milestones" value="3 · escrow-protected" />
      <Row label="Due" value="30 days" />
      <div className="mt-5 flex items-center gap-2 rounded-[14px] border border-white/[0.07] bg-black/20 px-3.5 py-3">
        <Link2 className="size-4 text-[#7f8c84]" />
        <span className={cn(mono, "flex-1 truncate text-[0.74rem] text-[#a9b4ad]")}>stablelane.vercel.app/pay/inv-2048</span>
        <span className="flex items-center gap-1.5 rounded-full bg-[#d0fb67] px-3 py-1.5 text-[0.72rem] font-semibold text-[#08100b]">
          <Send className="size-3" /> Send
        </span>
      </div>
    </div>
  );
}

function EscrowVisual() {
  return (
    <div className={cn(panel, "p-6")}>
      <div className="flex flex-col items-center text-center">
        <div className="w-full rounded-[16px] border border-white/[0.07] bg-black/20 px-4 py-3 text-left">
          <div className="text-[0.68rem] uppercase tracking-[0.14em] text-[#7f8c84]">From client wallet</div>
          <div className={cn(mono, "mt-1 text-[0.82rem] text-[#cfd8cd]")}>0x91c2…4e0b</div>
        </div>
        <ArrowDown className="my-3 size-4 text-[#7f8c84]" />
        <div className="w-full rounded-[18px] border border-[rgba(208,251,103,0.2)] bg-[rgba(208,251,103,0.05)] px-5 py-7">
          <LockKeyhole className="mx-auto size-6 text-[#d0fb67]" strokeWidth={1.6} />
          <div className={cn(mono, "mt-4 text-[2rem] font-medium tracking-[-0.03em] text-[#f3f7f1]")}>12,400.00</div>
          <div className="mt-1 text-[0.78rem] text-[#97a39c]">USDC locked in milestone escrow</div>
          <div className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full bg-black/30 px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#56d68b]" />
            <span className={cn(mono, "text-[0.7rem] text-[#a9b4ad]")}>MilestoneEscrow · 0x7a3f…c91e</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReleaseVisual() {
  return (
    <div className={cn(panel, "p-6")}>
      <div className="flex items-center gap-3 rounded-[16px] border border-[rgba(208,251,103,0.2)] bg-[rgba(208,251,103,0.05)] p-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d0fb67] text-[#08100b]">
          <Check className="size-4" strokeWidth={2.6} />
        </span>
        <div className="flex-1">
          <div className="text-[0.88rem] font-semibold text-[#eef3ec]">Milestone 2 approved</div>
          <div className={cn(mono, "text-[0.72rem] text-[#97a39c]")}>6,400.00 USDC · finalized in 0.42s</div>
        </div>
      </div>
      <Row label="Delivered" value="Nov 28" />
      <Row label="Approved by" value="Northwind Studio" />
      <Row label="Paid to" value="0x8a3f…2ab3" />
      <Row label="Received" value="+6,400.00 USDC" strong />
    </div>
  );
}

function PassportVisual() {
  const score = 86;
  const r = 52;
  const c = 2 * Math.PI * r;
  const signals = [
    { label: "Invoice volume", v: 92 },
    { label: "Escrow settlement", v: 100 },
    { label: "Client diversity", v: 74 },
    { label: "Arc activity", v: 78 },
  ];
  return (
    <div className={cn(panel, "p-6")}>
      <div className="flex items-center gap-6">
        <div className="relative h-[128px] w-[128px] shrink-0">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
            <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
            <motion.circle
              cx="64"
              cy="64"
              r={r}
              fill="none"
              stroke="#d0fb67"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={c}
              initial={{ strokeDashoffset: c }}
              animate={{ strokeDashoffset: c * (1 - score / 100) }}
              transition={{ duration: 1.2, ease: EASE_OUT }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn(mono, "text-[2rem] font-medium tracking-[-0.04em] text-[#f3f7f1]")}>{score}</span>
            <span className="text-[0.64rem] text-[#7f8c84]">of 100</span>
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-[0.95rem] font-semibold text-[#eef3ec]">
            Revenue Passport <BadgeCheck className="size-4 text-[#d0fb67]" />
          </div>
          <div className="mt-1 text-[0.78rem] leading-6 text-[#8b978f]">
            42 settled invoices · 11 clients
            <br />
            Verified on Arc
          </div>
        </div>
      </div>
      <ul className="mt-6 grid gap-3">
        {signals.map((s) => (
          <li key={s.label}>
            <div className="mb-1.5 flex justify-between text-[0.74rem]">
              <span className="text-[#8b978f]">{s.label}</span>
              <span className={cn(mono, "text-[#cfd8cd]")}>{s.v}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                className="h-full rounded-full bg-[#d0fb67]/80"
                initial={{ width: 0 }}
                animate={{ width: `${s.v}%` }}
                transition={{ duration: 1, ease: EASE_OUT, delay: 0.15 }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const visuals = [InvoiceVisual, EscrowVisual, ReleaseVisual, PassportVisual];

// ── Section ──────────────────────────────────────────────────────────────────

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const Visual = visuals[active];

  // Advance on its own unless the visitor is interacting or prefers reduced motion.
  useEffect(() => {
    if (paused || reduce) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % steps.length), 6000);
    return () => clearTimeout(t);
  }, [active, paused, reduce]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : steps.length - 1)) % steps.length;
    setActive(next);
    document.getElementById(`how-tab-${next}`)?.focus();
  };

  return (
    <section id="how" className="mx-auto w-[min(calc(100%-40px),1200px)] py-20 lg:py-28">
      <Reveal className="max-w-[40rem]">
        <div className={eyebrow}>How it works</div>
        <h2 className={cn(sectionTitle, "mt-4")}>From invoice to settled USDC, in one flow.</h2>
      </Reveal>

      <div
        className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-16"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div role="tablist" aria-label="Steps" aria-orientation="vertical" className="grid content-start gap-1.5">
          {steps.map((s, i) => {
            const on = active === i;
            return (
              <button
                key={s.n}
                id={`how-tab-${i}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls="how-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={cn(
                  "relative overflow-hidden rounded-[16px] border px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(208,251,103,.5)]",
                  on ? "border-white/[0.09] bg-white/[0.04]" : "border-transparent hover:bg-white/[0.02]",
                )}
              >
                <div className="flex items-baseline gap-3">
                  <span className={cn(mono, "text-[0.78rem]", on ? "text-[#d0fb67]" : "text-[#7f8c84]")}>{s.n}</span>
                  <span className={cn("text-[1.06rem] font-semibold tracking-[-0.01em]", on ? "text-[#f1f5ef]" : "text-[#8d9a92]")}>{s.title}</span>
                </div>
                <AnimatePresence initial={false}>
                  {on ? (
                    <motion.p
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                      className={cn(body, "overflow-hidden pl-[2.1rem] pt-2 text-[0.94rem]")}
                    >
                      {s.text}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
                {on && !paused && !reduce ? (
                  <motion.span
                    key={`bar-${active}`}
                    aria-hidden
                    className="absolute bottom-0 left-0 h-[2px] bg-[#d0fb67]"
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 6, ease: "linear" }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <div id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${active}`} className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-10 -z-10 bg-[radial-gradient(55%_55%_at_50%_50%,rgba(208,251,103,0.09),transparent_70%)] blur-2xl"
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              role="img"
              aria-label={`Illustration: ${steps[active].title}`}
            >
              <div aria-hidden="true">
                <Visual />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
