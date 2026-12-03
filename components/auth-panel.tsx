"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  MailCheck,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { ARC } from "@/lib/arc-network";
import { connectArcWallet } from "@/lib/arc-wallet";
import { BrandLockup } from "@/components/brand";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { getBaseUrl } from "@/lib/url";
import { buildWalletAuthMessage } from "@/lib/wallet-auth";
import {
  getSocialProviderOptions,
  getWalletProviderOptions,
  type SocialProviderKey,
  type WalletProviderOption,
} from "@/lib/auth-options";
import {
  readPreviewAccessEnabled,
  readVerifiedWallet,
  readWalletHint,
  shortWallet,
  writeAccessMode,
  writePreviewAccessEnabled,
  writeVerifiedWallet,
  writeWalletHint,
} from "@/lib/access-flow";
import { sanitizeNextPath, writePendingAuthMethod, writePostAuthNextPath } from "@/lib/auth-intent";
import { saveLinkedAuthMethod } from "@/lib/supabase-data";

type Mode = "signin" | "signup" | "magic" | "reset";
type Notice = { tone: "error" | "success"; text: string } | null;
/** After an email is sent, the form is replaced by a "check your inbox" card. */
type Sent = { kind: "confirm" | "magic" | "reset"; email: string } | null;

const MIN_PASSWORD = 8;

const COPY: Record<Mode, { title: string; lede: string }> = {
  signin: { title: "Welcome back", lede: "Sign in to your invoices, escrows and payouts." },
  signup: { title: "Create your account", lede: "Start invoicing in USDC and EURC. No platform fee for your first 12 months." },
  magic: { title: "Sign in by email", lede: "We'll email you a one-time link. No password needed." },
  reset: { title: "Reset your password", lede: "Enter your account email and we'll send you a link to choose a new password." },
};

/** Supabase's messages are written for developers; these are written for people. */
function friendlyAuthError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Check both, or reset your password.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Open the link we sent you, then sign in.";
  if (m.includes("already registered") || m.includes("already been registered")) return "There's already an account with this email. Sign in instead.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Too many attempts. Wait a minute, then try again.";
  if (m.includes("password should be") || m.includes("weak password")) return `Choose a stronger password: at least ${MIN_PASSWORD} characters, mixing letters and numbers.`;
  if (m.includes("invalid email") || m.includes("unable to validate email")) return "That email address doesn't look right.";
  if (m.includes("failed to fetch") || m.includes("network")) return "We couldn't reach the server. Check your connection and try again.";
  if (m.includes("user rejected") || m.includes("user denied") || m.includes("4001")) return "You cancelled the request in your wallet. Nothing changed.";
  return raw && raw.length < 140 ? raw : fallback;
}

/* ── small pieces ─────────────────────────────────────────────── */

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853" />
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05" />
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335" />
    </svg>
  );
}

function Field({
  id, label, aside, hint, children,
}: { id: string; label: string; aside?: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.8125rem] font-medium text-[#c9d6cc]">{label}</label>
        {aside}
      </div>
      {children}
      {hint ? <div id={`${id}-hint`} className="mt-2 text-[0.78rem] leading-relaxed text-[#8d9b92]">{hint}</div> : null}
    </div>
  );
}

const inputClass =
  "block h-12 w-full rounded-xl border border-white/[0.09] bg-white/[0.035] px-4 text-[0.9375rem] text-[#eef5ee] " +
  "placeholder:text-[#6f7d74] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-[border-color,background-color,box-shadow] duration-150 " +
  "hover:border-white/[0.16] focus:border-[#d0fb67]/60 focus:bg-white/[0.05] focus:outline-none focus:ring-4 focus:ring-[#d0fb67]/10 " +
  "aria-[invalid=true]:border-[#ff8b8b]/60";

function PrimaryButton({ busy, children, ...rest }: { busy?: boolean; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      aria-busy={busy || undefined}
      className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#d0fb67] px-5 text-[0.9375rem] font-semibold text-[#07100a] shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_10px_30px_-12px_rgba(208,251,103,0.55)] transition-[transform,background-color,box-shadow] duration-150 hover:bg-[#dbff7f] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function SecondaryButton({ children, className = "", ...rest }: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-4 text-[0.9rem] font-medium text-[#e6efe7] transition-[background-color,border-color] duration-150 hover:border-white/[0.18] hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

function NoticeBox({ notice }: { notice: Notice }) {
  return (
    <div aria-live="polite" role="status">
      <AnimatePresence initial={false}>
        {notice ? (
          <motion.div
            key={notice.text}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[0.84rem] leading-relaxed ${
              notice.tone === "error"
                ? "border-[#ff8b8b]/25 bg-[#ff6b6b]/[0.07] text-[#ffb3b3]"
                : "border-[#d0fb67]/25 bg-[#d0fb67]/[0.06] text-[#dcf7a0]"
            }`}
          >
            {notice.tone === "error"
              ? <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              : <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
            <span>{notice.text}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ── brand panel (wide screens) ───────────────────────────────── */

function EscrowPreview() {
  const rows = [
    { name: "Discovery & research", amount: "1,000.00", state: "Released", done: true },
    { name: "Design system", amount: "2,000.00", state: "Awaiting approval", done: false },
  ];
  return (
    <div className="relative rounded-2xl border border-white/[0.08] bg-[linear-gradient(180deg,rgba(20,34,25,0.9),rgba(11,20,14,0.92))] p-6 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="font-mono text-[0.7rem] tracking-[0.14em] text-[#8d9b92]">INV-2048</div>
          <div className="mt-1 text-[0.95rem] font-medium text-[#eef5ee]">Brand identity system</div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d0fb67]/25 bg-[#d0fb67]/[0.08] px-2.5 py-1 text-[0.72rem] font-medium text-[#d0fb67]">
          <span className="size-1.5 rounded-full bg-[#d0fb67]" aria-hidden="true" />
          In escrow
        </span>
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-[2rem] font-medium tracking-[-0.02em] text-[#f3f8f3] tabular-nums">3,000.00</span>
        <span className="text-[0.8rem] font-medium text-[#8d9b92]">USDC</span>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#56d68b] to-[#d0fb67]" />
      </div>
      <ul className="mt-5 divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3">
              <span className={`grid size-5 place-items-center rounded-full ${r.done ? "bg-[#d0fb67] text-[#07100a]" : "border border-white/20"}`} aria-hidden="true">
                {r.done ? <Check className="size-3" strokeWidth={3} /> : null}
              </span>
              <div>
                <div className="text-[0.85rem] text-[#e6efe7]">{r.name}</div>
                <div className={`text-[0.72rem] ${r.done ? "text-[#a8c97a]" : "text-[#8d9b92]"}`}>{r.state}</div>
              </div>
            </div>
            <span className="font-mono text-[0.82rem] text-[#c9d6cc] tabular-nums">{r.amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrandPanel() {
  const points = [
    "Clients pay into an escrow contract, not into Stablelane",
    "Each milestone releases on approval, or 7 days after delivery",
    "Paid in USDC or EURC, settled on Arc in seconds",
  ];
  return (
    <aside className="relative hidden overflow-hidden border-e border-white/[0.06] bg-[radial-gradient(120%_80%_at_0%_0%,rgba(86,214,139,0.12),transparent_55%),radial-gradient(90%_70%_at_100%_100%,rgba(208,251,103,0.08),transparent_60%),linear-gradient(180deg,#0a150f,#060d09)] lg:flex lg:flex-col">
      <div
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_80%_70%_at_30%_30%,#000,transparent)]"
        aria-hidden="true"
      />
      <div className="relative flex flex-1 flex-col justify-between gap-12 px-12 py-10 xl:px-16 xl:py-12">
        <Link href="/" aria-label="Stablelane home" className="inline-flex w-fit rounded-lg">
          <BrandLockup size={30} />
        </Link>

        <div className="max-w-[30rem]">
          <h2 className="font-display text-[clamp(2.4rem,3.4vw,3.4rem)] font-normal leading-[1.02] tracking-[-0.035em] text-[#f1f7f1]">
            Get paid for the work.
            <br />
            <em className="text-[#d0fb67]">Not chase it.</em>
          </h2>
          <ul className="mt-8 space-y-3.5">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-[#b4c3b8]">
                <span className="mt-[3px] grid size-5 shrink-0 place-items-center rounded-full bg-[#d0fb67]/[0.12] text-[#d0fb67] ring-1 ring-[#d0fb67]/25" aria-hidden="true">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="max-w-[30rem]">
          <EscrowPreview />
          <p className="mt-4 flex items-center gap-2 text-[0.78rem] text-[#8d9b92]">
            <ShieldCheck className="size-4 text-[#56d68b]" aria-hidden="true" />
            Non-custodial. Funds sit in a smart contract on {ARC.chainId === 5042 ? "Arc" : "Arc testnet"}.
          </p>
        </div>
      </div>
    </aside>
  );
}

/* ── main ─────────────────────────────────────────────────────── */

export function AuthPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const socialProviders = useMemo(() => getSocialProviderOptions().filter((s) => s.enabled), []);
  const nextPath = sanitizeNextPath(searchParams.get("next") || "/app");

  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"" | "form" | "wallet" | SocialProviderKey>("");
  const [notice, setNotice] = useState<Notice>(() => {
    const err = searchParams.get("error");
    return err ? { tone: "error", text: friendlyAuthError(err, "Sign-in didn't complete. Try again.") } : null;
  });
  const [sent, setSent] = useState<Sent>(null);
  const [invalid, setInvalid] = useState<"" | "email" | "password">("");
  // Wallet detection reads window, so it runs after mount to keep server and client HTML identical.
  const [wallets, setWallets] = useState<WalletProviderOption[]>([]);
  const [session, setSession] = useState<{ email: string; wallet: string }>({ email: "", wallet: "" });
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    setWallets(getWalletProviderOptions());
    writePostAuthNextPath(nextPath);
    setSession((s) => ({ ...s, wallet: readVerifiedWallet() || readWalletHint() }));

    (async () => {
      try {
        const res = await fetch("/api/wallet-auth/session");
        const json = await res.json();
        if (mounted && json?.verified && json?.address) {
          writeVerifiedWallet(json.address);
          setSession((s) => ({ ...s, wallet: json.address }));
        }
      } catch {}
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      if (mounted) setSession((s) => ({ ...s, email: data.session?.user?.email || "" }));
    })();

    if (!supabase) return () => { mounted = false; };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession((prev) => ({ ...prev, email: s?.user?.email || "" }));
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [nextPath, supabase]);

  function switchMode(next: Mode) {
    setMode(next);
    setNotice(null);
    setInvalid("");
    setSent(null);
    requestAnimationFrame(() => emailRef.current?.focus());
  }

  function fail(text: string, field: "" | "email" | "password" = "") {
    setNotice({ tone: "error", text });
    setInvalid(field);
  }

  function markSignedIn(method: "email" | "wallet") {
    writeAccessMode(method);
    writePreviewAccessEnabled(false);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setNotice(null);
    setInvalid("");
    const address = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return fail("Enter a valid email address.", "email");
    if ((mode === "signin" || mode === "signup") && !password) return fail("Enter your password.", "password");
    if (mode === "signup" && password.length < MIN_PASSWORD) return fail(`Use at least ${MIN_PASSWORD} characters for your password.`, "password");
    if (!supabase) return fail("Sign-in isn't available right now. Please try again shortly.");

    setBusy("form");
    writePostAuthNextPath(nextPath);
    const redirect = `${getBaseUrl()}/auth/callback`;
    try {
      if (mode === "signin") {
        writePendingAuthMethod("email_password");
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
        markSignedIn("email");
        try { await saveLinkedAuthMethod("email_password"); } catch {}
        setNotice({ tone: "success", text: "Signed in. Opening your workspace…" });
        router.push(nextPath);
        return; // keep the button busy while navigating
      }
      if (mode === "signup") {
        writePendingAuthMethod("email_password");
        const { data, error } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        // With email confirmation off, Supabase signs the user in straight away.
        if (data.session) {
          markSignedIn("email");
          router.push("/app/start");
          return;
        }
        markSignedIn("email");
        setSent({ kind: "confirm", email: address });
      } else if (mode === "magic") {
        writePendingAuthMethod("email_magic_link");
        const { error } = await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        markSignedIn("email");
        setSent({ kind: "magic", email: address });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${getBaseUrl()}/auth/reset` });
        if (error) throw error;
        setSent({ kind: "reset", email: address });
      }
    } catch (error) {
      fail(friendlyAuthError(error, "Something went wrong. Try again."));
    }
    setBusy("");
  }

  async function onGoogle(provider: SocialProviderKey) {
    if (!supabase) return fail("Sign-in isn't available right now. Please try again shortly.");
    setBusy(provider);
    setNotice(null);
    writePendingAuthMethod("google_oauth");
    writePostAuthNextPath(nextPath);
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${getBaseUrl()}/auth/callback` } });
    if (error) { fail(friendlyAuthError(error, "Google sign-in didn't start. Try again.")); setBusy(""); return; }
    markSignedIn("email");
  }

  async function onWallet() {
    const provider = (window as Window & { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
    if (!provider) return fail("No wallet found in this browser. Install MetaMask, Rabby or OKX Wallet, then try again.");
    setBusy("wallet");
    setNotice(null);
    writePendingAuthMethod("wallet_siwe");
    writePostAuthNextPath(nextPath);
    try {
      const address = await connectArcWallet();
      const res = await fetch("/api/wallet-auth/nonce", { method: "POST" });
      const challenge = await res.json();
      if (!challenge?.nonce || !challenge?.issuedAt || !challenge?.domain || !challenge?.uri) throw new Error("We couldn't start wallet sign-in. Try again.");
      const message = buildWalletAuthMessage({ address, nonce: challenge.nonce, domain: challenge.domain, uri: challenge.uri, chainId: ARC.chainId, issuedAt: challenge.issuedAt });
      const signature = (await provider.request({ method: "personal_sign", params: [message, address] })) as string;
      const verify = await fetch("/api/wallet-auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, signature, chainId: ARC.chainId }),
      });
      const json = await verify.json();
      if (!verify.ok || !json?.ok || !json?.address) throw new Error(json?.error || "We couldn't verify your wallet. Try again.");
      markSignedIn("wallet");
      writeWalletHint(address);
      writeVerifiedWallet(json.address);
      setNotice({ tone: "success", text: "Wallet verified. Opening your workspace…" });
      router.push(nextPath);
    } catch (error) {
      fail(friendlyAuthError(error, "Wallet sign-in didn't complete. Try again."));
      setBusy("");
    }
  }

  function continueSession() {
    writeAccessMode(session.email ? "email" : session.wallet ? "wallet" : readPreviewAccessEnabled() ? "preview" : "wallet");
    router.push(nextPath);
  }

  const copy = COPY[mode];
  const passwordMode = mode === "signin" || mode === "signup";
  const signedInAs = session.email || (session.wallet ? shortWallet(session.wallet) : "");

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <BrandPanel />

        <main id="main" tabIndex={-1} className="relative flex min-h-dvh flex-col px-5 pb-8 pt-5 outline-none sm:px-10 lg:px-14">
          <header className="flex items-center justify-between gap-4">
            <Link href="/" aria-label="Stablelane home" className="rounded-lg lg:invisible">
              <BrandLockup size={26} />
            </Link>
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[0.84rem] text-[#a3b2a8] transition-colors hover:text-[#eef5ee]">
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              Back to site
            </Link>
          </header>

          <div className="flex flex-1 justify-center pb-10 pt-[clamp(2rem,9vh,6.5rem)]">
            <div className="w-full max-w-[25rem]">
              {signedInAs && !sent ? (
                <div className="mb-8 flex items-center justify-between gap-3 rounded-2xl border border-[#d0fb67]/20 bg-[#d0fb67]/[0.05] p-4">
                  <div className="min-w-0">
                    <div className="text-[0.75rem] text-[#a8c97a]">You're signed in as</div>
                    <div className="truncate text-[0.9rem] font-medium text-[#eef5ee]">{signedInAs}</div>
                  </div>
                  <button
                    type="button"
                    onClick={continueSession}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#d0fb67] px-3.5 text-[0.84rem] font-semibold text-[#07100a] transition-colors hover:bg-[#dbff7f]"
                  >
                    Continue <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.section
                    key="sent"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    aria-labelledby="sent-title"
                  >
                    <div className="grid size-14 place-items-center rounded-2xl border border-[#d0fb67]/25 bg-[#d0fb67]/[0.08] text-[#d0fb67]">
                      <MailCheck className="size-7" strokeWidth={1.6} aria-hidden="true" />
                    </div>
                    <h1 id="sent-title" className="mt-6 font-display text-[2.4rem] font-normal leading-[1.05] tracking-[-0.03em] text-[#f1f7f1]">
                      Check your inbox
                    </h1>
                    <p className="mt-3 text-[0.95rem] leading-relaxed text-[#a3b2a8]">
                      {sent.kind === "confirm" && <>We sent a confirmation link to <strong className="font-medium text-[#eef5ee]">{sent.email}</strong>. Open it to activate your account.</>}
                      {sent.kind === "magic" && <>We sent a sign-in link to <strong className="font-medium text-[#eef5ee]">{sent.email}</strong>. It works once and expires in an hour.</>}
                      {sent.kind === "reset" && <>If <strong className="font-medium text-[#eef5ee]">{sent.email}</strong> has an account, a link to choose a new password is on its way.</>}
                    </p>
                    <p className="mt-4 text-[0.84rem] leading-relaxed text-[#8d9b92]">
                      Nothing there after a minute? Check spam, or send it again.
                    </p>
                    <div className="mt-8 space-y-3">
                      <SecondaryButton type="button" onClick={() => setSent(null)}>Use a different email</SecondaryButton>
                      <button type="button" onClick={() => switchMode("signin")} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 text-[0.86rem] text-[#a3b2a8] transition-colors hover:text-[#eef5ee]">
                        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> Back to sign in
                      </button>
                    </div>
                  </motion.section>
                ) : (
                  <motion.section
                    key="form"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    aria-labelledby="auth-title"
                  >
                    <h1 id="auth-title" className="font-display text-[2.6rem] font-normal leading-[1.02] tracking-[-0.035em] text-[#f1f7f1] sm:text-[2.85rem]">
                      {copy.title}
                    </h1>
                    <p className="mt-3 text-[0.95rem] leading-relaxed text-[#a3b2a8]">{copy.lede}</p>

                    {passwordMode ? (
                      <div role="tablist" aria-label="Account" className="relative mt-8 grid grid-cols-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
                        {(["signin", "signup"] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            role="tab"
                            id={`auth-tab-${m}`}
                            aria-controls="auth-form"
                            aria-selected={mode === m}
                            onClick={() => mode !== m && switchMode(m)}
                            className={`relative h-10 rounded-[9px] text-[0.875rem] font-medium transition-colors ${mode === m ? "text-[#07100a]" : "text-[#a3b2a8] hover:text-[#eef5ee]"}`}
                          >
                            {mode === m ? (
                              <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-[9px] bg-[#d0fb67] shadow-[0_1px_0_rgba(255,255,255,0.4)_inset]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
                            ) : null}
                            <span className="relative">{m === "signin" ? "Sign in" : "Create account"}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <button type="button" onClick={() => switchMode("signin")} className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-[0.86rem] text-[#a3b2a8] transition-colors hover:text-[#eef5ee]">
                        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> Back to sign in with password
                      </button>
                    )}

                    <form
                      id="auth-form"
                      onSubmit={onSubmit}
                      noValidate
                      className="mt-7 space-y-5"
                      {...(passwordMode ? { role: "tabpanel", "aria-labelledby": `auth-tab-${mode}` } : { "aria-labelledby": "auth-title" })}
                    >
                      <Field id="auth-email" label="Email">
                        <input
                          ref={emailRef}
                          id="auth-email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete={mode === "signup" ? "email" : "username"}
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          value={email}
                          onChange={(e) => { setEmail(e.target.value); if (invalid === "email") setInvalid(""); }}
                          placeholder="you@company.com"
                          aria-invalid={invalid === "email" || undefined}
                          className={inputClass}
                        />
                      </Field>

                      {passwordMode ? (
                        <Field
                          id="auth-password"
                          label="Password"
                          hint={mode === "signup" ? `At least ${MIN_PASSWORD} characters.` : undefined}
                        >
                          <div className="relative">
                            <input
                              id="auth-password"
                              name="password"
                              type={showPassword ? "text" : "password"}
                              autoComplete={mode === "signup" ? "new-password" : "current-password"}
                              required
                              minLength={mode === "signup" ? MIN_PASSWORD : undefined}
                              value={password}
                              onChange={(e) => { setPassword(e.target.value); if (invalid === "password") setInvalid(""); }}
                              placeholder={mode === "signup" ? "Create a password" : "Your password"}
                              aria-invalid={invalid === "password" || undefined}
                              aria-describedby={mode === "signup" ? "auth-password-hint" : undefined}
                              className={`${inputClass} pe-12`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              aria-pressed={showPassword}
                              className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-e-xl text-[#8d9b92] transition-colors hover:text-[#eef5ee]"
                            >
                              {showPassword ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
                            </button>
                          </div>
                          {mode === "signin" ? (
                            // After the field, so Tab goes email → password → sign in, as people expect.
                            <div className="mt-2 flex justify-end">
                              <button type="button" onClick={() => switchMode("reset")} className="min-h-6 rounded text-[0.8rem] font-medium text-[#d0fb67] underline-offset-4 hover:underline">
                                Forgot password?
                              </button>
                            </div>
                          ) : null}
                        </Field>
                      ) : null}

                      <NoticeBox notice={notice} />

                      <PrimaryButton type="submit" busy={busy === "form"} disabled={Boolean(busy)}>
                        {mode === "signin" && (busy === "form" ? "Signing in…" : "Sign in")}
                        {mode === "signup" && (busy === "form" ? "Creating account…" : "Create account")}
                        {mode === "magic" && (busy === "form" ? "Sending link…" : "Email me a sign-in link")}
                        {mode === "reset" && (busy === "form" ? "Sending link…" : "Send reset link")}
                      </PrimaryButton>

                      {mode === "signin" ? (
                        <button type="button" onClick={() => switchMode("magic")} className="mx-auto flex min-h-11 items-center rounded text-[0.86rem] text-[#a3b2a8] underline-offset-4 transition-colors hover:text-[#eef5ee] hover:underline">
                          Email me a sign-in link instead
                        </button>
                      ) : null}
                    </form>

                    {mode !== "reset" ? (
                      <>
                        <div className="my-7 flex items-center gap-4" role="presentation">
                          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/[0.1]" />
                          <span aria-hidden="true" className="text-[0.75rem] tracking-[0.06em] text-[#8d9b92]">OR</span>
                          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/[0.1]" />
                        </div>
                        <div className="space-y-3">
                          {socialProviders.map((s) => (
                            <SecondaryButton key={s.key} type="button" onClick={() => onGoogle(s.key)} disabled={Boolean(busy)}>
                              {busy === s.key ? <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> : <GoogleIcon />}
                              Continue with Google
                            </SecondaryButton>
                          ))}
                          <SecondaryButton type="button" onClick={onWallet} disabled={Boolean(busy)} aria-describedby="wallet-note">
                            {busy === "wallet" ? <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> : <Wallet className="size-[18px] text-[#d0fb67]" aria-hidden="true" />}
                            {busy === "wallet" ? "Check your wallet…" : wallets.length === 1 && wallets[0].key !== "injected" ? `Continue with ${wallets[0].label}` : "Continue with wallet"}
                          </SecondaryButton>
                          <p id="wallet-note" className="text-balance text-center text-[0.75rem] leading-relaxed text-[#8d9b92]">
                            {wallets.length
                              ? "You'll sign a message to prove it's your wallet. No transaction, no fee."
                              : "Works with MetaMask, Rabby, OKX and other browser wallets."}
                          </p>
                        </div>
                      </>
                    ) : null}
                  </motion.section>
                )}
              </AnimatePresence>
            </div>
          </div>

          <footer className="flex flex-col items-center gap-3 text-center text-[0.78rem] leading-relaxed text-[#8d9b92] sm:flex-row sm:justify-between sm:text-start">
            <p>
              By continuing you agree to the{" "}
              <Link href="/terms" className="text-[#c9d6cc] underline decoration-white/20 underline-offset-4 hover:decoration-[#d0fb67]">Terms</Link> and{" "}
              <Link href="/privacy" className="text-[#c9d6cc] underline decoration-white/20 underline-offset-4 hover:decoration-[#d0fb67]">Privacy Policy</Link>.
            </p>
            <Link href="/app" className="inline-flex min-h-11 items-center text-[#a3b2a8] transition-colors hover:text-[#eef5ee]">
              Explore the demo workspace
            </Link>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}
