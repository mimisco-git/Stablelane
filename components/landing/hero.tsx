import { ARC, ARC_LABEL } from "@/lib/arc-network";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettlementCard } from "@/components/landing/settlement-card";
import { container } from "@/components/landing/ui";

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

// Entrance animations are CSS (.hero-rise / .hero-word in globals.css) so the hero
// paints on first load, before any JavaScript runs.
const rise = (delay: number) => ({ style: { animationDelay: `${delay}s` } });

export function Hero() {
  return (
    <section className="relative overflow-x-clip">
      {/* Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-280px] -z-10 h-[820px] w-[1300px] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(150,220,90,0.13),transparent_70%)]"
      />

      <div className="mx-auto grid w-[min(calc(100%-40px),1200px)] items-center gap-20 pb-28 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-36 lg:pt-24">
        <div className="text-center lg:text-left">
          <div className="hero-rise" {...rise(0)}>
            <Link
              href="/app"
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/[0.09] bg-white/[0.03] py-1.5 pl-1.5 pr-3.5 text-[0.78rem] text-[#a9b4ad] transition-colors hover:border-white/[0.16] hover:text-[#eef3ec]"
            >
              <span className="rounded-full bg-[rgba(208,251,103,0.12)] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#d0fb67]">
                Live
              </span>
              Running on {ARC_LABEL}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <h1 className="mx-auto mt-8 max-w-[15ch] font-display text-[clamp(3rem,5.6vw,4.9rem)] leading-[0.95] tracking-[-0.05em] text-[#f3f7f1] lg:mx-0">
            {headline.map((word, i) => (
              <span key={i} className="-mb-[0.16em] inline-block overflow-hidden pb-[0.16em] align-bottom">
                <span
                  className={`hero-word inline-block ${word.accent ? "italic text-[#d0fb67]" : ""}`}
                  style={{ animationDelay: `${0.06 + i * 0.05}s` }}
                >
                  {word.text}
                </span>
                {i < headline.length - 1 && " "}
              </span>
            ))}
          </h1>

          <p
            className="hero-rise mx-auto mt-7 max-w-[34rem] text-[1.06rem] leading-[1.75] text-[#97a39c] lg:mx-0"
            {...rise(0.5)}
          >
            Invoice in USDC or EURC, have clients fund escrow before work starts, and get paid milestone by milestone.
            Every settled invoice builds a verifiable earnings history. Final on Arc in under a second.
          </p>

          <div
            className="hero-rise mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            {...rise(0.62)}
          >
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/app">
                Open workspace
                <ArrowRight className="transition-transform group-hover/button:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <a href="#how">See how it works</a>
            </Button>
          </div>

          <dl
            className="hero-rise mx-auto mt-12 grid max-w-[30rem] grid-cols-3 border-t border-white/[0.07] pt-6 lg:mx-0"
            {...rise(0.74)}
          >
            {[
              { v: "<1s", l: "Settlement finality" },
              { v: "$0.01", l: "Per transaction" },
              { v: "0%*", l: "Platform fee" },
            ].map((s, i) => (
              <div key={s.l} className={i > 0 ? "border-l border-white/[0.07] pl-4 sm:pl-6" : ""}>
                <dt className="sr-only">{s.l}</dt>
                <dd className="num text-[1.2rem] font-medium tracking-[-0.02em] text-[#eef3ec]">
                  {s.v}
                </dd>
                <dd aria-hidden="true" className="mt-1 text-[0.72rem] text-[#7f8c84]">
                  {s.l}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          className="hero-rise px-1 sm:px-12 lg:pl-8 lg:pr-0"
          role="img"
          aria-label="Example: a 12,400 USDC invoice in milestone escrow. The first milestone is released; the rest unlock as the client approves them."
          {...rise(0.3)}
        >
          <div aria-hidden="true">
            <SettlementCard />
          </div>
        </div>
      </div>

      {/* Built-with strip */}
      <div className="border-y border-white/[0.06] bg-[rgba(4,9,6,0.55)]">
        <div className="mx-auto flex w-[min(calc(100%-40px),1200px)] flex-col items-center gap-5 py-7 md:flex-row md:justify-between">
          <span className="text-[0.7rem] uppercase tracking-[0.18em] text-[#7f8c84]">Built on Circle infrastructure</span>
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {["Arc", "USDC", "CCTP V2", "EURC", "USYC", "Gateway"].map((name) => (
              <li key={name} className="font-[family-name:var(--font-mono)] text-[0.88rem] tracking-[0.04em] text-[#8b978f]">
                {name}
              </li>
            ))}
            <li>
              <a
                href={ARC.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="hit-area inline-flex items-center gap-1 text-[0.78rem] text-[#7f8c84] transition-colors hover:text-[#d0fb67]"
              >
                Arcscan <ArrowUpRight className="size-3" />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
