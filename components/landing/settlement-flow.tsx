"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { BadgeCheck, CircleCheck, FileText, LockKeyhole, Split, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const steps: { icon: LucideIcon; step: string; detail: string }[] = [
  { icon: FileText, step: "Invoice created", detail: "USDC · Milestone terms · Client portal ready" },
  { icon: LockKeyhole, step: "Escrow funded", detail: "Client locks the full amount on Arc before work starts" },
  { icon: CircleCheck, step: "Milestone approved", detail: "Release executes in <1s · Ledger updates automatically" },
  { icon: Split, step: "Payout routed", detail: "Designer 60% · Developer 30% · PM 10% · One settlement" },
  { icon: BadgeCheck, step: "Revenue Passport updated", detail: "On-chain history grows · Score builds · Trust compounds" },
];

/**
 * The invoice → settlement flow. When it scrolls into view the steps complete one by one,
 * with a progress rail filling alongside, like a payment moving through the lane.
 */
export function SettlementFlow() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const reduce = useReducedMotion();
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (reduce) {
      setDone(steps.length);
      return;
    }
    if (!inView) return;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setDone(n);
      if (n >= steps.length) window.clearInterval(id);
    }, 520);
    return () => window.clearInterval(id);
  }, [inView, reduce]);

  return (
    <ol ref={ref} className="relative grid gap-3">
      {/* Progress rail behind the icons */}
      <span aria-hidden="true" className="absolute bottom-7 left-[34px] top-7 w-px bg-white/8" />
      <motion.span
        aria-hidden="true"
        className="absolute left-[34px] top-7 w-px origin-top bg-primary/60"
        style={{ bottom: 28 }}
        initial={false}
        animate={{ scaleY: steps.length > 1 ? Math.max(0, done - 1) / (steps.length - 1) : 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />

      {steps.map(({ icon: Icon, step, detail }, i) => {
        const complete = i < done;
        return (
          <li
            key={step}
            className={cn(
              "relative flex items-center gap-4 rounded-[16px] border px-4 py-3 transition-colors duration-500",
              complete ? "border-[rgba(201,255,96,.18)] bg-[rgba(201,255,96,.045)]" : "border-white/7 bg-white/[0.03]",
            )}
          >
            <span
              className={cn(
                "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-500",
                complete
                  ? "border-[rgba(201,255,96,.35)] bg-[#0d1a11] text-primary shadow-[0_0_18px_rgba(201,255,96,.25)]"
                  : "border-white/10 bg-[#0b140e] text-[var(--muted-2)]",
              )}
            >
              <Icon className="size-4" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[0.86rem] font-bold">{step}</div>
              <div className="text-[0.74rem] text-muted-foreground">{detail}</div>
            </div>
            <motion.span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-primary"
              initial={false}
              animate={{ opacity: complete ? 0.9 : 0.15, scale: complete ? 1 : 0.6 }}
              transition={{ duration: 0.4 }}
            />
          </li>
        );
      })}
    </ol>
  );
}
