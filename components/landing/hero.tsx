"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const trustSignals = [
  { label: "Built on Arc", sub: "Chain ID 5042002" },
  { label: "Powered by Circle", sub: "USDC · CCTP · DCW · USYC" },
  { label: "Open source", sub: "github.com/mimisco-git" },
  { label: "Testnet live", sub: "stablelane.vercel.app" },
];

const headline: { text: string; accent?: boolean }[] = [
  { text: "The" },
  { text: "settlement" },
  { text: "infrastructure" },
  { text: "for" },
  { text: "the" },
  { text: "global", accent: true },
  { text: "freelance" },
  { text: "economy." },
];

export function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  // The glow drifts and fades as the hero scrolls away.
  const glowY = useTransform(scrollY, [0, 600], [0, 140]);
  const glowOpacity = useTransform(scrollY, [0, 600], [1, 0.2]);

  // The entrance runs in CSS (see .hero-rise in globals.css) so the hero paints
  // immediately, before JavaScript loads. Framer Motion only drives the scroll effect.
  const rise = (delay: number) => ({ style: { animationDelay: `${delay}s` } });

  return (
    <section className="relative mx-auto w-[min(calc(100%-36px),1280px)] pb-24 pt-24 sm:pt-28">
      <motion.div
        aria-hidden="true"
        style={reduce ? undefined : { y: glowY, opacity: glowOpacity }}
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-[min(900px,100vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(201,255,96,0.08)_0%,transparent_70%)]"
      />

      <div className="hero-rise" {...rise(0)}>
      <div className="mb-6 flex items-center justify-center gap-2.5 sm:gap-3">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="whitespace-nowrap text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-primary min-[400px]:text-[0.68rem] sm:text-[0.72rem] sm:tracking-[0.16em]">
          Circle Developer Grant · 2026 Applicant
        </span>
      </div>
      </div>

      <h1 className="mx-auto mb-6 max-w-[16ch] text-center font-display text-[clamp(3.1rem,8vw,8rem)] leading-[0.9] tracking-[-0.06em]">
        {headline.map((word, i) => (
          <span key={i} className="-mb-[0.16em] inline-block overflow-hidden pb-[0.16em] align-bottom">
            <span
              className={`hero-word inline-block ${word.accent ? "text-primary" : ""}`}
              style={{ animationDelay: `${0.08 + i * 0.055}s` }}
            >
              {word.text}
            </span>
            {i < headline.length - 1 && " "}
          </span>
        ))}
      </h1>

      <p
        {...rise(0.55)}
        className="hero-rise mx-auto mb-9 max-w-[560px] text-center text-[1.02rem] leading-8 text-muted-foreground sm:text-[1.06rem]"
      >
        Stablelane is a stablecoin-native revenue OS built on Arc. Milestone escrow, AI-powered invoice
        management, payout splits, and an on-chain Revenue Passport. Powered by Circle.
      </p>

      <div {...rise(0.68)} className="hero-rise flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        <Button asChild size="lg">
          <Link href="/app">
            Open workspace
            <ArrowRight className="transition-transform group-hover/button:translate-x-1" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <a href="#products">Explore the platform</a>
        </Button>
      </div>

      <ul {...rise(0.82)} className="hero-rise mt-14 flex flex-wrap items-center justify-center gap-3">
        {trustSignals.map((t) => (
          <li
            key={t.label}
            className="flex items-center gap-2.5 rounded-full border border-white/8 bg-white/[0.03] px-4 py-2"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-[0.8rem] font-semibold text-foreground">{t.label}</span>
            <span className="text-[0.72rem] text-muted-foreground">{t.sub}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
