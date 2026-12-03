"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { writeAccessMode, writePreviewAccessEnabled } from "@/lib/access-flow";

const MIN_PASSWORD = 8;
const inputClass =
  "block h-12 w-full rounded-xl border border-white/[0.09] bg-white/[0.035] px-4 pe-12 text-[0.9375rem] text-[#eef5ee] placeholder:text-[#6f7d74] " +
  "transition-[border-color,box-shadow] duration-150 hover:border-white/[0.16] focus:border-[#d0fb67]/60 focus:outline-none focus:ring-4 focus:ring-[#d0fb67]/10 aria-[invalid=true]:border-[#ff8b8b]/60";

/** Landing page for the password-reset email: the link signs the user in for recovery, then they pick a new password. */
export function ResetPasswordPanel() {
  const router = useRouter();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) { setReady("no"); return; }
    let settled = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) { settled = true; setReady("yes"); }
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) { settled = true; setReady("yes"); } });
    // The recovery token in the link is exchanged asynchronously; give it a moment before calling the link invalid.
    const timer = setTimeout(() => { if (!settled) setReady("no"); }, 4000);
    return () => { clearTimeout(timer); subscription.unsubscribe(); };
  }, [supabase]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    if (password.length < MIN_PASSWORD) { setError(`Use at least ${MIN_PASSWORD} characters.`); return; }
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(/same/i.test(error.message) ? "Choose a password you haven't used before." : "We couldn't save your new password. Request a new reset link and try again.");
      setBusy(false);
      return;
    }
    writeAccessMode("email");
    writePreviewAccessEnabled(false);
    router.push("/app");
  }

  return (
    <main id="main" tabIndex={-1} className="flex min-h-dvh flex-col px-5 pb-8 pt-5 outline-none sm:px-10">
      <header>
        <Link href="/" aria-label="Stablelane home" className="inline-flex rounded-lg"><BrandLockup size={26} /></Link>
      </header>
      <div className="flex flex-1 justify-center pb-10 pt-[clamp(2rem,9vh,6.5rem)]">
        <div className="w-full max-w-[25rem]">
          <div className="grid size-14 place-items-center rounded-2xl border border-[#d0fb67]/25 bg-[#d0fb67]/[0.08] text-[#d0fb67]">
            <KeyRound className="size-7" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <h1 className="mt-6 font-display text-[2.6rem] font-normal leading-[1.02] tracking-[-0.035em] text-[#f1f7f1]">
            {ready === "no" ? "This link has expired" : "Choose a new password"}
          </h1>

          {ready === "no" ? (
            <>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-[#a3b2a8]">
                Reset links work once and expire after an hour. Request a new one and use the latest email.
              </p>
              <Link href="/auth" className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#d0fb67] text-[0.9375rem] font-semibold text-[#07100a] transition-colors hover:bg-[#dbff7f]">
                Back to sign in
              </Link>
            </>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
              <div>
                <label htmlFor="new-password" className="mb-2 block text-[0.8125rem] font-medium text-[#c9d6cc]">New password</label>
                <div className="relative">
                  <input
                    id="new-password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={MIN_PASSWORD}
                    value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }}
                    aria-invalid={Boolean(error) || undefined} aria-describedby="new-password-hint" disabled={ready !== "yes"}
                    className={inputClass} autoFocus
                  />
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
                    className="absolute inset-y-0 end-0 grid w-12 place-items-center text-[#8d9b92] hover:text-[#eef5ee]">
                    {show ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
                  </button>
                </div>
                <p id="new-password-hint" className="mt-2 text-[0.78rem] text-[#8d9b92]">At least {MIN_PASSWORD} characters.</p>
              </div>
              <div aria-live="polite">
                {error ? (
                  <p className="flex items-start gap-2.5 rounded-xl border border-[#ff8b8b]/25 bg-[#ff6b6b]/[0.07] px-3.5 py-3 text-[0.84rem] text-[#ffb3b3]">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{error}
                  </p>
                ) : null}
              </div>
              <button type="submit" disabled={busy || ready !== "yes"} aria-busy={busy || undefined}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d0fb67] text-[0.9375rem] font-semibold text-[#07100a] transition-colors hover:bg-[#dbff7f] disabled:opacity-60">
                {busy || ready === "checking" ? <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> : null}
                {ready === "checking" ? "Checking your link…" : busy ? "Saving…" : "Save and sign in"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
