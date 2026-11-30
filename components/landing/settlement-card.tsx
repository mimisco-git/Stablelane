"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Check, Lock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { mono, panel, usd } from "@/components/landing/ui";

// A live product mock: milestone 2 of an invoice releases on a loop.
// phase 0: locked · 1: releasing · 2: released (receipt shows) · 3: hold, then reset.
const PHASE_MS = [1800, 1500, 3200, 900];

const milestones = [
  { title: "Discovery & research", amount: 3000 },
  { title: "Design system", amount: 6400 },
  { title: "Handoff & QA", amount: 3000 },
];

const review = [
  { label: "Delivered by you", doneAlways: true },
  { label: "Approved by Northwind", doneAlways: false },
  { label: "Paid to your wallet", doneAlways: false },
];

export function SettlementCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (reduce) {
      setPhase(2);
      return;
    }
    if (!inView) return;
    const t = window.setTimeout(() => setPhase((p) => (p + 1) % 4), PHASE_MS[phase]);
    return () => window.clearTimeout(t);
  }, [phase, inView, reduce]);

  const released = phase >= 2;
  const releasedTotal = released ? 9400 : 3000;

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[540px]">
      {/* Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(60%_60%_at_60%_35%,rgba(208,251,103,0.16),transparent_70%)] blur-2xl"
      />

      {/* Invoice */}
      <div className={cn(panel, "relative overflow-hidden p-5 sm:p-6")}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className={cn(mono, "text-[0.7rem] text-[#7d8a82]")}>INV-2048</div>
            <div className="mt-1 text-[1.02rem] font-semibold text-[#eef3ec]">Brand identity system</div>
            <div className="mt-0.5 text-[0.8rem] text-[#8b978f]">Northwind Studio</div>
          </div>
          <div className="text-right">
            <div className={cn(mono, "text-[1.35rem] font-medium tracking-[-0.02em] text-[#eef3ec]")}>
              12,400.00
            </div>
            <div className={cn(mono, "text-[0.68rem] text-[#7d8a82]")}>USDC · Milestone escrow</div>
          </div>
        </div>

        {/* Released progress */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-[0.72rem]">
            <span className="text-[#8b978f]">Released</span>
            <span className={cn(mono, "text-[#eef3ec]")}>
              {usd(releasedTotal)} <span className="text-[#6f7b74]">/ 12,400.00</span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-[linear-gradient(90deg,#9be15d,#d0fb67)]"
              initial={false}
              animate={{ width: `${(releasedTotal / 12400) * 100}%` }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>

        {/* Milestones */}
        <ul className="mt-5 grid gap-2">
          {milestones.map((m, i) => {
            const state =
              i === 0 ? "released" : i === 2 ? "locked" : released ? "released" : phase === 1 ? "releasing" : "locked";
            return (
              <li
                key={m.title}
                className={cn(
                  "relative flex items-center gap-3 overflow-hidden rounded-[14px] border px-3.5 py-3 transition-colors duration-500",
                  state === "released"
                    ? "border-[rgba(208,251,103,0.16)] bg-[rgba(208,251,103,0.05)]"
                    : "border-white/[0.06] bg-white/[0.02]",
                )}
              >
                {state === "releasing" && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[rgba(208,251,103,0.09)]"
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: PHASE_MS[1] / 1000, ease: "easeInOut" }}
                  />
                )}
                <span
                  className={cn(
                    "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-500",
                    state === "released"
                      ? "border-[rgba(208,251,103,0.35)] bg-[rgba(208,251,103,0.12)] text-[#d0fb67]"
                      : "border-white/10 text-[#6f7b74]",
                  )}
                >
                  {state === "released" ? (
                    <Check className="size-3.5" strokeWidth={2.4} />
                  ) : state === "releasing" ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#d0fb67]" />
                  ) : (
                    <Lock className="size-3" strokeWidth={2} />
                  )}
                </span>
                <span className="relative min-w-0 flex-1">
                  <span className="block truncate text-[0.84rem] font-medium text-[#e4ebe2]">{m.title}</span>
                  <span className="block text-[0.7rem] capitalize text-[#7d8a82]">
                    {state === "releasing" ? "Releasing on Arc…" : state}
                  </span>
                </span>
                <span className={cn(mono, "relative text-[0.84rem] text-[#dfe7dd]")}>{usd(m.amount)}</span>
              </li>
            );
          })}
        </ul>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-4">
          <span className="h-1.5 w-1.5 rounded-full bg-[#56d68b]" />
          <span className={cn(mono, "text-[0.7rem] text-[#6f7b74]")}>Arc · escrow 0x7a3f…c91e</span>
        </div>
      </div>

      {/* Client review (floats over the invoice on wide screens) */}
      <div
        className={cn(
          panel,
          "relative mt-3 p-4 sm:absolute sm:-bottom-[110px] sm:-left-12 sm:mt-0 sm:w-[250px] sm:bg-[rgba(14,22,17,0.94)]",
        )}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[0.74rem] font-semibold text-[#e4ebe2]">Client review</span>
          <span className={cn(mono, "text-[0.68rem]", released ? "text-[#d0fb67]" : "text-[#7d8a82]")}>
            {released ? "+6,400.00" : "Auto-release in 7d"}
          </span>
        </div>
        <ul className="grid gap-2">
          {review.map((r) => {
            const done = r.doneAlways || released;
            return (
              <li key={r.label} className="flex items-center gap-2.5 text-[0.72rem]">
                <motion.span
                  className="flex size-4 shrink-0 items-center justify-center rounded-full border"
                  initial={false}
                  animate={{
                    backgroundColor: done ? "rgba(208,251,103,1)" : "rgba(0,0,0,0)",
                    borderColor: done ? "rgba(208,251,103,1)" : "rgba(255,255,255,0.14)",
                  }}
                  transition={{ duration: 0.4 }}
                >
                  {done ? <Check className="size-2.5 text-[#08100b]" strokeWidth={3.5} /> : null}
                </motion.span>
                <span className={done ? "text-[#dfe7dc]" : "text-[#7d8a82]"}>{r.label}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Settlement receipt */}
      <div className="pointer-events-none absolute -top-[70px] right-0 sm:-right-8" aria-live="polite">
        <AnimatePresence>
          {released && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={cn(panel, "flex items-center gap-3 bg-[rgba(14,22,17,0.94)] px-4 py-3")}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d0fb67] text-[#08100b]">
                <Zap className="size-4" strokeWidth={2.2} />
              </span>
              <span>
                <span className="block text-[0.76rem] font-semibold text-[#eef3ec]">6,400 USDC released</span>
                <span className={cn(mono, "block text-[0.66rem] text-[#8b978f]")}>finalized in 0.42s</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Passport chip */}
      <div className={cn(panel, "absolute -left-10 -top-[26px] hidden items-center gap-2.5 bg-[rgba(14,22,17,0.94)] px-3.5 py-2.5 lg:flex")}>
        <span className="text-[0.68rem] text-[#8b978f]">Revenue Passport</span>
        <motion.span
          key={released ? "86" : "82"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(mono, "text-[0.9rem] font-medium", released ? "text-[#d0fb67]" : "text-[#eef3ec]")}
        >
          {released ? "86" : "82"}
        </motion.span>
      </div>
    </div>
  );
}
