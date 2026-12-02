"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Distance in px the element rises while fading in. */
  y?: number;
  as?: "div" | "section" | "li" | "span";
};

/**
 * Fades and lifts its content in the first time it scrolls into view.
 * Reduced-motion visitors get a plain fade: <SmoothScroll> sets MotionConfig reducedMotion="user".
 */
export function Reveal({ children, className, delay = 0, y = 24, as = "div" }: RevealProps) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.8, delay, ease: EASE_OUT }}
    >
      {children}
    </Comp>
  );
}

const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const staggerChild: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

/** Reveals its <StaggerItem> children one after another. */
export function Stagger({
  children,
  className,
  ...rest
}: { children: React.ReactNode; className?: string } & Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "className" | keyof import("framer-motion").MotionProps>) {
  return (
    <motion.div
      {...rest}
      className={className}
      variants={staggerParent}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={cn("h-full min-w-0", className)} variants={staggerChild}>
      {children}
    </motion.div>
  );
}

/**
 * Counts up to a figure like "$1.5T", "60M+" or "8.78%" when it scrolls into view.
 * Prefix, suffix and decimal places are taken from the string itself.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const match = value.match(/^([^\d]*)([\d.,]+)(.*)$/);
  const prefix = match?.[1] ?? "";
  const numText = (match?.[2] ?? "0").replace(/,/g, "");
  const suffix = match?.[3] ?? "";
  const target = Number(numText);
  const decimals = numText.includes(".") ? numText.split(".")[1].length : 0;

  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  // Same first render on server and client; the final value is applied in the effect.
  const [display, setDisplay] = useState(match ? (0).toFixed(decimals) : numText);

  useEffect(() => {
    if (!inView || reduce || !match) {
      setDisplay(numText);
      return;
    }
    const controls = animate(0, target, {
      duration: 1.6,
      ease: EASE_OUT,
      onUpdate: (v) => setDisplay(v.toFixed(decimals)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce]);

  return (
    <span ref={ref} className={className}>
      {/* Screen readers get the final value once; the counting animation is hidden from them. */}
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {prefix}
        {display}
        {suffix}
      </span>
    </span>
  );
}
