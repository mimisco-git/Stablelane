"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronRight, Ellipsis, LogIn, LogOut, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { readWalletHint, shortWallet } from "@/lib/access-flow";
import { useAppEnvironment } from "@/lib/use-app-environment";
import { GlobalSearch } from "@/components/global-search";
import { cn } from "@/lib/utils";
import { appNav, crumbsFor, isActive } from "./nav";

function useSession() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [wallet, setWallet] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setWallet(readWalletHint());
    if (!supabase) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user?.email || "");
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setEmail(session?.user?.email || ""));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  return { supabase, email, wallet, ready };
}

function unreadCount(): number {
  try {
    const list = JSON.parse(localStorage.getItem("stablelane_notifications") || "[]");
    return list.filter((n: { read: boolean }) => !n.read).length;
  } catch {
    return 0;
  }
}

function Brand() {
  return (
    <Link href="/app" className="flex items-center gap-2.5 px-2">
      <span className="relative size-8 overflow-hidden rounded-[10px] border border-white/10 bg-[#0c1610]">
        <Image src="/brand/stablelane-mark.svg" alt="" fill className="object-cover" priority />
      </span>
      <span className="font-display text-[1.32rem] font-semibold leading-none tracking-[-0.03em] text-[#f1f5ef]">
        Stablelane<span className="text-[var(--accent)]">.</span>
      </span>
    </Link>
  );
}

function NetworkPill() {
  const { ready, network } = useAppEnvironment();
  if (!ready) return null;
  return (
    <Link
      href="/app/arc"
      title={network.chainId ? `Chain ${network.chainId} · ${network.gasToken} gas` : "Network not configured"}
      className="hidden h-9 items-center gap-2 rounded-[10px] border border-white/[0.07] bg-white/[0.03] px-3 text-[0.8rem] text-[#b9c6bd] transition hover:bg-white/[0.06] hover:text-[#eaf1ea] md:flex"
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--accent-2)] opacity-50" />
        <span className="relative inline-flex size-2 rounded-full bg-[var(--accent-2)]" />
      </span>
      {network.label}
    </Link>
  );
}

function Sidebar({ onNavigate, hideBrand = false }: { onNavigate?: () => void; hideBrand?: boolean }) {
  const pathname = usePathname() || "/app";
  const { supabase, email, wallet, ready } = useSession();
  const router = useRouter();
  const identity = email || (wallet ? shortWallet(wallet) : "");
  const initials = (email || wallet || "P").replace(/^0x/, "").slice(0, 2).toUpperCase();

  async function signOut() {
    await supabase?.auth.signOut();
    router.push("/");
  }

  return (
    <div className="flex h-full flex-col">
      {hideBrand ? null : (
        <div className="flex h-16 shrink-0 items-center px-3">
          <Brand />
        </div>
      )}

      <div className="px-3 pb-3">
        <Link
          href="/app/invoices/new"
          onClick={onNavigate}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] text-[0.86rem] font-bold text-[#08100b] shadow-[0_8px_30px_-8px_rgba(201,255,96,.45)] transition hover:-translate-y-px hover:shadow-[0_12px_36px_-8px_rgba(201,255,96,.6)]"
        >
          <Plus className="size-4" strokeWidth={2.5} />
          New invoice
        </Link>
      </div>

      <nav className="app-nav-scroll flex-1 overflow-y-auto px-3 pb-4" data-lenis-prevent>
        {appNav.map((group) => (
          <div key={group.label} className="mt-3.5 first:mt-1">
            <div className="mb-1.5 px-2.5 text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-[#5f6d64]">
              {group.label}
            </div>
            <ul className="grid gap-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href, pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-[34px] items-center gap-2.5 rounded-[10px] px-2.5 text-[0.86rem] font-medium transition",
                        active
                          ? "bg-white/[0.06] text-[#f1f5ef] shadow-[inset_0_1px_0_rgba(255,255,255,.05)]"
                          : "text-[#8d9a92] hover:bg-white/[0.035] hover:text-[#e4ebe4]",
                      )}
                    >
                      {active ? (
                        <span className="absolute -left-3 top-[7px] h-5 w-[3px] rounded-r-full bg-[var(--accent)]" />
                      ) : null}
                      <Icon
                        className={cn("size-[17px] shrink-0", active ? "text-[var(--accent)]" : "text-[#6f7d74]")}
                        strokeWidth={1.75}
                      />
                      {item.label}
                      {item.label === "Agent" ? (
                        <span className="ml-auto rounded-full border border-[rgba(201,255,96,.2)] px-1.5 py-px text-[0.58rem] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                          AI
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/[0.06] p-3">
        <div className="flex items-center gap-2.5 rounded-[14px] px-1.5 py-1.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#c9ff60,#5fd88a)] text-[0.7rem] font-bold text-[#08100b]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[0.8rem] font-medium text-[#e4ebe4]">
              {ready ? identity || "Preview workspace" : " "}
            </div>
            <div className="text-[0.7rem] text-[#6f7d74]">{identity ? "Signed in" : "Not signed in"}</div>
          </div>
          {email ? (
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex size-8 items-center justify-center rounded-[10px] text-[#6f7d74] transition hover:bg-white/5 hover:text-[#e4ebe4]"
            >
              <LogOut className="size-4" />
            </button>
          ) : (
            <Link
              href="/auth"
              title="Sign in"
              aria-label="Sign in"
              className="flex size-8 items-center justify-center rounded-[10px] text-[#6f7d74] transition hover:bg-white/5 hover:text-[#e4ebe4]"
            >
              <LogIn className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Topbar() {
  const pathname = usePathname() || "/app";
  const crumbs = crumbsFor(pathname);
  const [unread, setUnread] = useState(0);
  useEffect(() => setUnread(unreadCount()), [pathname]);

  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-white/[0.06]">
      <div className="flex h-16 items-center gap-3 px-4 short:h-12 sm:px-6 lg:px-8">

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[0.86rem]">
          <span className="hidden text-[#6f7d74] sm:inline">Workspace</span>
          {crumbs.map((c, i) => (
            <span key={c + i} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight className={cn("size-3.5 shrink-0 text-[#4c5951]", i === 0 && "hidden sm:block")} />
              <span className={cn("truncate", i === crumbs.length - 1 ? "font-medium text-[#eaf1ea]" : "text-[#8d9a92]")}>
                {c}
              </span>
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <NetworkPill />
          <GlobalSearch />
          <Link
            href="/app/notifications"
            title="Notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            className="relative flex size-9 items-center justify-center rounded-[10px] border border-white/[0.07] bg-white/[0.03] text-[#9aab9f] transition hover:bg-white/[0.06] hover:text-[#eaf1ea]"
          >
            <Bell className="size-4" />
            {unread > 0 ? (
              <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-[var(--accent)] text-[0.58rem] font-bold text-[#08100b]">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Link>
          <Link
            href="/app/invoices/new"
            className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[#08100b] transition hover:-translate-y-px sm:hidden"
            aria-label="New invoice"
          >
            <Plus className="size-4" strokeWidth={2.5} />
          </Link>
        </div>
      </div>
    </header>
  );
}

/** One slim strip in place of the old stacked auth and access banners. */
function SessionStrip() {
  const { supabase, email, wallet, ready } = useSession();
  if (!ready || email || wallet) return null;
  return (
    <div className="border-b border-[rgba(201,255,96,.1)] bg-[rgba(201,255,96,.045)]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-[0.8rem] sm:px-6 lg:px-8">
        <span className="flex items-center gap-2 text-[#cfe9a0]">
          <span className="size-1.5 rounded-full bg-[var(--accent)]" />
          <strong className="font-semibold text-[var(--accent)]">Preview mode.</strong>
          <span className="text-[#a9b8ad]">
            {supabase
              ? "Sign in to keep invoices and escrows synced across devices."
              : "Sign-in isn't configured on this deployment, so data stays in this browser."}
          </span>
        </span>
        <span className="ml-auto flex items-center gap-2">
          <Link href="/start" className="hit-area rounded-full px-3 py-1 font-medium text-[#a9b8ad] transition hover:text-[#eaf1ea]">
            Access options
          </Link>
          {supabase ? (
            <Link
              href="/auth"
              className="hit-area rounded-full bg-[var(--accent)] px-3.5 py-1 font-semibold text-[#08100b] transition hover:-translate-y-px"
            >
              Sign in
            </Link>
          ) : null}
        </span>
      </div>
    </div>
  );
}

const TABS = appNav[0].items.slice(0, 4);

/** Bottom tab bar on phones: the four most-used sections plus "More" for everything else. */
function TabBar({ onMore, moreOpen, moreRef }: { onMore: () => void; moreOpen: boolean; moreRef: React.RefObject<HTMLButtonElement | null> }) {
  const pathname = usePathname() || "/app";
  const inTabs = TABS.some((t) => isActive(t.href, pathname));
  return (
    <nav
      aria-label="Primary"
      className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid h-[58px] max-w-[560px] grid-cols-5 short:h-11">
        {TABS.map((tab) => {
          const active = isActive(tab.href, pathname);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-[0.66rem] font-medium tracking-[0.01em] transition-colors focus-visible:outline-none focus-visible:text-[var(--accent)] short:flex-row short:gap-1.5 short:text-[0.75rem]",
                  active ? "text-[var(--accent)]" : "text-[#8d9a92] active:text-[#e4ebe4]",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2 : 1.6} aria-hidden />
                {tab.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            ref={moreRef}
            type="button"
            onClick={onMore}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(
              "flex h-full w-full flex-col items-center justify-center gap-1 text-[0.66rem] font-medium tracking-[0.01em] transition-colors focus-visible:outline-none focus-visible:text-[var(--accent)] short:flex-row short:gap-1.5 short:text-[0.75rem]",
              moreOpen || !inTabs ? "text-[var(--accent)]" : "text-[#8d9a92]",
            )}
          >
            <Ellipsis className="size-[22px]" strokeWidth={moreOpen || !inTabs ? 2 : 1.6} aria-hidden />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** "More" as a bottom sheet: every section, the account row, and New invoice. */
function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const focusables = () => [...(panel.current?.querySelectorAll<HTMLElement>("a,button") ?? [])];
    // Focus the sheet itself (no ring on touch); Tab moves into its items.
    requestAnimationFrame(() => panel.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const items = focusables();
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1]?.focus();
      } else if (i === -1) {
        e.preventDefault();
        items[0]?.focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0]?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <motion.button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="All sections"
            tabIndex={-1}
            className="glass-sheet glass-edge absolute inset-x-0 bottom-0 flex max-h-[86dvh] flex-col rounded-t-[24px] pb-[env(safe-area-inset-bottom)] outline-none"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 38 }}
            data-lenis-prevent
          >
            <div className="flex shrink-0 justify-center pb-1 pt-2.5" aria-hidden>
              <span className="h-1 w-9 rounded-full bg-white/[0.16]" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Sidebar onNavigate={onClose} hideBrand />
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => setMoreOpen(false), [pathname]);
  const closeMore = useCallback(() => {
    setMoreOpen(false);
    requestAnimationFrame(() => moreRef.current?.focus());
  }, []);

  return (
    <div className="app-scope min-h-dvh">
      <aside className="glass-bar fixed inset-y-0 left-0 z-50 hidden w-[248px] border-r border-white/[0.06] lg:block">
        <Sidebar />
      </aside>

      <div className="lg:pl-[248px]">
        <Topbar />
        <SessionStrip />
        <main id="main" tabIndex={-1} className="px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-8 short:pb-[calc(72px+env(safe-area-inset-bottom))] short:pt-5 sm:px-6 lg:px-8 lg:pb-20 lg:pt-10">
          <div className="mx-auto w-full max-w-[1240px]">{children}</div>
        </main>
      </div>

      <TabBar onMore={() => setMoreOpen(true)} moreOpen={moreOpen} moreRef={moreRef} />
      <MoreSheet open={moreOpen} onClose={closeMore} />
    </div>
  );
}
