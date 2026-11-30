"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronRight, LogIn, LogOut, Menu, Plus, X } from "lucide-react";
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

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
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
      <div className="flex h-16 shrink-0 items-center px-3">
        <Brand />
      </div>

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
              className="flex size-8 items-center justify-center rounded-[10px] text-[#6f7d74] transition hover:bg-white/5 hover:text-[#e4ebe4]"
            >
              <LogOut className="size-4" />
            </button>
          ) : (
            <Link
              href="/auth"
              title="Sign in"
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

function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname() || "/app";
  const crumbs = crumbsFor(pathname);
  const [unread, setUnread] = useState(0);
  useEffect(() => setUnread(unreadCount()), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[rgba(6,12,8,.72)] backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="-ml-1 flex size-9 items-center justify-center rounded-[10px] text-[#9aab9f] transition hover:bg-white/5 lg:hidden"
        >
          <Menu className="size-5" />
        </button>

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
          <Link href="/start" className="rounded-full px-3 py-1 font-medium text-[#a9b8ad] transition hover:text-[#eaf1ea]">
            Access options
          </Link>
          {supabase ? (
            <Link
              href="/auth"
              className="rounded-full bg-[var(--accent)] px-3.5 py-1 font-semibold text-[#08100b] transition hover:-translate-y-px"
            >
              Sign in
            </Link>
          ) : null}
        </span>
      </div>
    </div>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="app-scope min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[248px] border-r border-white/[0.06] bg-[rgba(5,10,7,.82)] backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {open ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[min(84vw,288px)] border-r border-white/[0.08] bg-[#070d09] shadow-[20px_0_80px_rgba(0,0,0,.6)] animate-in slide-in-from-left duration-200">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3.5 z-10 flex size-9 items-center justify-center rounded-[10px] text-[#9aab9f] hover:bg-white/5"
            >
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[248px]">
        <Topbar onMenu={() => setOpen(true)} />
        <SessionStrip />
        <main className="px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-10">
          <div className="mx-auto w-full max-w-[1240px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
