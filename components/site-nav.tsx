"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { ArrowRight, Menu, X } from "lucide-react";
import { navLinks } from "@/lib/site";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Which landing section is in view, for the sliding highlight. */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const ids = navLinks.map((l) => l.href.replace("#", ""));
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        let best: string | null = null;
        let score = 0;
        for (const [id, ratio] of visible) if (ratio > score) [best, score] = [id, ratio];
        setActive(score > 0 ? best : null);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [enabled]);
  return active;
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const reduce = useReducedMotion();
  // Present on marketing pages that use smooth scrolling; undefined elsewhere.
  const lenis = useLenis();
  const activeSection = useActiveSection(isHome);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  // Section links ("#products") only resolve on the home page; elsewhere, send them home first.
  const sectionHref = (href: string) => (isHome || !href.startsWith("#") ? href : `/${href}`);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session?.user)));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => menuButton.current?.focus());
  }, []);

  // While the sheet is open: lock page scroll, close on Escape, keep Tab inside, close when the layout goes desktop.
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    lenis?.stop();
    const first = sheet.current?.querySelector<HTMLElement>("a,button");
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !sheet.current) return;
      const items = [menuButton.current, ...sheet.current.querySelectorAll<HTMLElement>("a,button")].filter(Boolean) as HTMLElement[];
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onWide = () => mq.matches && close(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      lenis?.start();
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [open, close, lenis]);

  useEffect(() => setOpen(false), [pathname]);

  const solid = scrolled || open || !isHome;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3">
      <nav
        aria-label="Main"
        className={cn(
          "relative z-10 mx-auto flex h-14 w-full max-w-[1240px] items-center justify-between gap-4 rounded-[18px] border pl-3 pr-2 transition-[background-color,border-color,box-shadow] duration-500 sm:pl-4",
          solid
            ? "border-white/[0.08] bg-[rgba(8,14,10,0.72)] shadow-[0_12px_40px_-16px_rgba(0,0,0,.8),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-2xl backdrop-saturate-150"
            : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(201,255,96,.5)]" aria-label="Stablelane home">
          <span className="relative size-8 overflow-hidden rounded-[10px] border border-white/10 bg-[#0c1610]">
            <Image src="/brand/stablelane-mark.svg" alt="" fill className="object-cover" priority />
          </span>
          <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-[#f1f5ef]">
            Stablelane<span className="text-[var(--accent)]">.</span>
          </span>
        </Link>

        <ul className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 lg:flex">
          {navLinks.map((item) => {
            const isActive = isHome && activeSection === item.href.slice(1);
            return (
              <li key={item.href} className="relative">
                {isActive ? (
                  <motion.span
                    layoutId="site-nav-active"
                    className="absolute inset-0 rounded-[10px] bg-white/[0.07]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                    aria-hidden
                  />
                ) : null}
                <Link
                  href={sectionHref(item.href)}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative block rounded-[10px] px-3.5 py-2 text-[0.84rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(201,255,96,.5)]",
                    isActive ? "text-[#f1f5ef]" : "text-[#93a198] hover:text-[#f1f5ef]",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-1.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] px-2.5 py-1 text-[0.68rem] font-medium uppercase tracking-[0.12em] text-[#8d9a92] md:flex">
            <span className="size-1.5 rounded-full bg-[var(--accent)] motion-safe:animate-pulse" aria-hidden />
            Testnet
          </span>
          {signedIn ? (
            <Link
              href="/app"
              className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-[var(--accent)] px-4 text-[0.86rem] font-semibold text-[#06100a] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1f5ef]"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/auth"
                className="hidden h-10 items-center rounded-[12px] px-3.5 text-[0.86rem] font-medium text-[#c3cec6] transition hover:text-[#f1f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(201,255,96,.5)] sm:inline-flex"
              >
                Sign in
              </Link>
              <Link
                href="/auth"
                className="inline-flex h-10 items-center rounded-[12px] bg-[var(--accent)] px-4 text-[0.86rem] font-semibold text-[#06100a] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1f5ef]"
              >
                Start free
              </Link>
            </>
          )}
          <button
            ref={menuButton}
            type="button"
            onClick={() => (open ? close() : setOpen(true))}
            className="flex size-11 items-center justify-center rounded-[12px] text-[#c3cec6] transition hover:bg-white/[0.06] hover:text-[#f1f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(201,255,96,.5)] lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-menu"
          >
            {open ? <X className="size-5" strokeWidth={1.75} /> : <Menu className="size-5" strokeWidth={1.75} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="sheet"
            id="site-menu"
            ref={sheet}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0.12 : 0.28, ease: EASE }}
            className="fixed inset-x-0 bottom-0 top-0 z-0 overflow-y-auto bg-[#060b08] px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-24 backdrop-blur-2xl lg:hidden"
            data-lenis-prevent
          >
            <ul className="mx-auto grid max-w-[560px]">
              {navLinks.map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduce ? 0 : 0.04 + i * 0.04, duration: 0.32, ease: EASE }}
                  className="border-b border-white/[0.06]"
                >
                  <Link
                    href={sectionHref(item.href)}
                    onClick={() => close(false)}
                    className="flex min-h-14 items-center justify-between py-3 font-display text-[1.9rem] leading-none tracking-[-0.02em] text-[#f1f5ef] focus-visible:outline-none focus-visible:text-[var(--accent)]"
                  >
                    {item.label}
                    <ArrowRight className="size-5 text-[#4c5951]" aria-hidden />
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : 0.22, duration: 0.32, ease: EASE }}
              className="mx-auto mt-8 grid max-w-[560px] gap-2.5"
            >
              {signedIn ? (
                <Link
                  href="/app"
                  onClick={() => close(false)}
                  className="flex h-12 items-center justify-center rounded-[14px] bg-[var(--accent)] text-[0.95rem] font-semibold text-[#06100a]"
                >
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth"
                    onClick={() => close(false)}
                    className="flex h-12 items-center justify-center rounded-[14px] bg-[var(--accent)] text-[0.95rem] font-semibold text-[#06100a]"
                  >
                    Start free
                  </Link>
                  <Link
                    href="/auth"
                    onClick={() => close(false)}
                    className="flex h-12 items-center justify-center rounded-[14px] border border-white/[0.1] text-[0.95rem] font-medium text-[#e4ebe4]"
                  >
                    Sign in
                  </Link>
                </>
              )}
              <p className="mt-3 flex items-center justify-center gap-2 text-[0.78rem] text-[#6f7d74]">
                <span className="size-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
                Running on Arc testnet
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
