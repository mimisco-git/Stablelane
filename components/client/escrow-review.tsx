"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Check, Clock, Loader2, MessageCircleWarning, RefreshCw, TriangleAlert, Wallet } from "lucide-react";
import {
  MILESTONE_STATUS,
  connectArcWallet,
  walletErrorKey,
  type EscrowSnapshot,
  type OnChainMilestone,
} from "@/lib/arc-wallet";
import { ARC } from "@/lib/arc-network";
import { useLocale, useTranslations } from "next-intl";

// Reading and approving need viem; load it on first use so the page itself stays light.
const loadChain = () => import("@/lib/escrow-client");
import { Card, Eyebrow, formatMoney, shortAddress } from "@/components/client/client-ui";

export type EscrowProgress = { released: number; total: number; awaitingReview: number; cancelled: boolean };

const EXPLORER = ARC.explorerUrl;
const toNumber = (units: bigint) => Number(units) / 1_000_000;

function formatMoment(unixSeconds: number, locale?: string) {
  return new Date(unixSeconds * 1000).toLocaleString(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * The client's view of an escrow: what's been released, what's waiting for their approval,
 * and when each requested milestone releases on its own. Reads the contract directly, so it is
 * always current even if Stablelane's database is behind.
 */
export function EscrowReview({
  invoiceId,
  escrowAddress,
  currency,
  senderName,
  onProgress,
}: {
  invoiceId: string;
  escrowAddress: string;
  currency: string;
  senderName?: string | null;
  onProgress?: (p: EscrowProgress) => void;
}) {
  const t = useTranslations("client.review");
  const tw = useTranslations("client.wallet");
  const locale = useLocale();
  const moment = (unix: number) => formatMoment(unix, locale);
  const walletMessage = (error: unknown, fallback: string) => {
    const key = walletErrorKey(error);
    return key ? tw(key) : fallback;
  };
  const [snapshot, setSnapshot] = useState<EscrowSnapshot | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [wallet, setWallet] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  // Buttons swap in place (approve → confirm → approve), so focus is moved by hand;
  // otherwise screen-reader and keyboard users are dropped at the top of the page.
  const lastConfirming = useRef<number | null>(null);
  useEffect(() => {
    if (confirming !== null) {
      lastConfirming.current = confirming;
      document.getElementById(`confirm-${confirming}`)?.focus();
    } else if (lastConfirming.current !== null) {
      document.getElementById(`approve-${lastConfirming.current}`)?.focus();
      lastConfirming.current = null;
    }
  }, [confirming]);
  const [concernFor, setConcernFor] = useState<number | null>(null);
  const [busy, setBusy] = useState<"connect" | number | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string; tx?: string } | null>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const { readEscrowSnapshot } = await loadChain();
      const snap = await readEscrowSnapshot(escrowAddress);
      setSnapshot(snap);
      const released = snap.milestones.filter((m) => m.status === MILESTONE_STATUS.Released).length;
      const awaitingReview = snap.milestones.filter((m) => m.status === MILESTONE_STATUS.Requested).length;
      onProgress?.({ released, total: snap.milestones.length, awaitingReview, cancelled: snap.cancelled });
    } catch {
      setLoadError(true);
    }
  }, [escrowAddress, onProgress]);

  useEffect(() => {
    load();
  }, [load]);

  const sender = senderName || t("theSender");
  const isPayer = wallet && snapshot ? wallet.toLowerCase() === snapshot.client.toLowerCase() : false;

  async function connect() {
    setBusy("connect");
    setNotice(null);
    try {
      setWallet(await connectArcWallet());
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[id^="approve-"]:not(:disabled)')?.focus());
    } catch (error) {
      setNotice({ tone: "error", text: walletMessage(error, t("connectError")) });
    } finally {
      setBusy(null);
    }
  }

  async function approve(m: OnChainMilestone) {
    setBusy(m.index);
    setNotice(null);
    try {
      const { approveMilestone } = await loadChain();
      const tx = await approveMilestone(escrowAddress, m.index);
      setConfirming(null);
      setNotice({ tone: "success", text: t("releasedNotice", { amount: `${formatMoney(toNumber(m.amount))} ${currency}`, sender, title: m.title }), tx });
      await load();
    } catch (error) {
      setNotice({ tone: "error", text: walletMessage(error, t("releaseError")) });
    } finally {
      setBusy(null);
    }
  }

  if (loadError) {
    return (
      <Card className="p-6">
        <Eyebrow>{t("title")}</Eyebrow>
        <p className="mt-3 text-[0.88rem] leading-6 text-[#8d9a92]">{t("networkError", { network: ARC.label })}</p>
        <button
          type="button"
          onClick={load}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.86rem] text-[#e4ebe4] transition hover:border-white/[0.14]"
        >
          <RefreshCw className="size-4" aria-hidden /> {t("tryAgain")}
        </button>
      </Card>
    );
  }

  if (!snapshot) {
    return (
      <Card className="p-6" aria-busy="true">
        <Eyebrow>{t("title")}</Eyebrow>
        <div className="mt-4 grid gap-2.5" role="status" aria-label={t("loading")}>
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-[12px] bg-white/[0.04]" />
          ))}
        </div>
      </Card>
    );
  }

  const releasedUnits = snapshot.milestones.filter((m) => m.status === MILESTONE_STATUS.Released).reduce((s, m) => s + m.amount, BigInt(0));
  const totalUnits = snapshot.milestones.reduce((s, m) => s + m.amount, BigInt(0));
  const waiting = snapshot.milestones.filter((m) => m.status === MILESTONE_STATUS.Requested);

  const noticeBox = (notice: { tone: "success" | "error"; text: string; tx?: string }) => (
    <div
      className={
        "mt-4 rounded-[12px] border px-4 py-3 text-[0.84rem] leading-6 " +
        (notice.tone === "error"
          ? "border-[rgba(255,120,120,.22)] bg-[rgba(255,120,120,.06)] text-[#f3c2c2]"
          : "border-[rgba(86,214,139,.25)] bg-[rgba(86,214,139,.06)] text-[#bfeccd]")
      }
    >
      {notice.text}{" "}
      {notice.tx ? (
        <a href={`${EXPLORER}/tx/${notice.tx}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline underline-offset-2">
          {t("viewTx")} <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      ) : null}
    </div>
  );

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Eyebrow>{t("title")}</Eyebrow>
        <span className="num text-[0.78rem] text-[#8d9a92]">
          {t("releasedOf", { released: formatMoney(toNumber(releasedUnits)), total: formatMoney(toNumber(totalUnits)), currency })}
        </span>
      </div>

      {snapshot.cancelled ? (
        <p className="mt-4 rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[0.86rem] leading-6 text-[#c3cec6]">
          {t("cancelled")}
        </p>
      ) : waiting.length > 0 ? (
        <p className="mt-3 text-[0.86rem] leading-6 text-[#c3cec6]">
          {t("readyForReview", { count: waiting.length })}
        </p>
      ) : null}

      <ol className="mt-4 grid gap-2.5">
        {snapshot.milestones.map((m) => {
          const amount = `${formatMoney(toNumber(m.amount))} ${currency}`;
          const autoAt = m.requestedAt + snapshot.disputeWindowSeconds;
          const requested = m.status === MILESTONE_STATUS.Requested && !snapshot.cancelled;
          const released = m.status === MILESTONE_STATUS.Released;
          return (
            <li
              key={m.index}
              className={
                "rounded-[14px] border px-4 py-3.5 " +
                (requested ? "border-[rgba(208,251,103,.28)] bg-[rgba(208,251,103,.04)]" : "border-white/[0.06] bg-white/[0.02]")
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={
                      "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border " +
                      (released
                        ? "border-transparent bg-[var(--accent)] text-[#08100b]"
                        : requested
                          ? "border-[rgba(208,251,103,.5)] text-[var(--accent)]"
                          : "border-white/[0.1] text-[#7f8c84]")
                    }
                    aria-hidden
                  >
                    {released ? <Check className="size-3.5" strokeWidth={3} /> : requested ? <Clock className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[0.92rem] text-[#e4ebe4]">{m.title || t("milestoneN", { n: m.index + 1 })}</div>
                    <div className="mt-0.5 text-[0.8rem] leading-5 text-[#8d9a92]">
                      {released
                        ? t("released")
                        : requested
                          ? <>
                              <span className="block">{t("deliveredAt", { date: moment(m.requestedAt) })}</span>
                              <span className="block">{t("autoReleaseAt", { date: moment(autoAt) })}</span>
                            </>
                          : snapshot.cancelled
                            ? t("refunded")
                            : t("waitingDelivery")}
                    </div>
                  </div>
                </div>
                <span className="num shrink-0 text-[0.92rem] text-[#e4ebe4]">{formatMoney(toNumber(m.amount))}</span>
              </div>

              {requested ? (
                <div className="mt-3.5 border-t border-white/[0.06] pt-3.5">
                  {confirming === m.index ? (
                    <div id={`confirm-${m.index}`} tabIndex={-1} role="group" aria-label={t("confirmGroup", { title: m.title })} className="rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[rgba(208,251,103,.5)]">
                      <p className="text-[0.86rem] leading-6 text-[#e4ebe4]">
                        {t("confirmText", { amount, sender })}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => approve(m)}
                          disabled={busy !== null}
                          className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[0.88rem] font-semibold text-[#08100b] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-70"
                        >
                          {busy === m.index ? <><Loader2 className="size-4 animate-spin" aria-hidden /> {t("releasing")}</> : t("confirmYes", { amount })}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          disabled={busy !== null}
                          className="inline-flex h-10 items-center rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.88rem] text-[#e4ebe4] transition hover:border-white/[0.14]"
                        >
                          {t("notYet")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {!wallet ? (
                        <button
                          type="button"
                          onClick={connect}
                          disabled={busy !== null}
                          className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[0.88rem] font-semibold text-[#08100b] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-70"
                        >
                          {busy === "connect" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Wallet className="size-4" aria-hidden />}
                          {t("connectToApprove")}
                        </button>
                      ) : (
                        <button
                          id={`approve-${m.index}`}
                          type="button"
                          onClick={() => setConfirming(m.index)}
                          disabled={!isPayer || busy !== null}
                          className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[0.88rem] font-semibold text-[#08100b] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Check className="size-4" strokeWidth={2.5} aria-hidden /> {t("approve")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConcernFor(concernFor === m.index ? null : m.index)}
                        aria-expanded={concernFor === m.index}
                        className="inline-flex h-10 items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.88rem] text-[#e4ebe4] transition hover:border-white/[0.14]"
                      >
                        <MessageCircleWarning className="size-4 text-[#8d9a92]" aria-hidden /> {t("somethingWrong")}
                      </button>
                    </div>
                  )}

                  {concernFor === m.index && confirming !== m.index ? (
                    <ConcernForm
                      invoiceId={invoiceId}
                      escrowAddress={escrowAddress}
                      milestone={m}
                      sender={sender}
                      autoReleaseLabel={moment(autoAt)}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {wallet && !isPayer ? (
        <div role="alert" className="mt-4 flex gap-2.5 rounded-[12px] border border-[rgba(245,179,122,.25)] bg-[rgba(245,179,122,.06)] px-4 py-3 text-[0.84rem] leading-6 text-[#f1d2b4]">
          <TriangleAlert className="mt-1 size-4 shrink-0 text-[#f5b37a]" aria-hidden />
          <span>
            {t("wrongWallet", { wallet: shortAddress(wallet), payer: shortAddress(snapshot.client) })}
          </span>
        </div>
      ) : null}

      {/* Live regions stay in the page so screen readers announce what appears in them. */}
      <div role="status" aria-atomic="true">{notice?.tone === "success" ? noticeBox(notice) : null}</div>
      <div role="alert" aria-atomic="true">{notice?.tone === "error" ? noticeBox(notice) : null}</div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-[0.78rem] text-[#7f8c84]">
        <span>
          {t.rich("paidFrom", { address: shortAddress(snapshot.client), mono: (c) => <span className="mono text-[#a9b8ad]">{c}</span> })}
          {wallet && isPayer ? ` · ${t("connected")}` : ""}
        </span>
        <a
          href={`${EXPLORER}/address/${escrowAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hit-area inline-flex items-center gap-1 transition hover:text-[var(--accent)]"
        >
          {t("escrowLink", { address: shortAddress(escrowAddress) })} <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </div>
    </Card>
  );
}

const concernKey = (escrow: string, index: number) => `stablelane_concern_${escrow.toLowerCase()}_${index}`;

/** Lets the client tell the sender what's wrong. Doesn't stop the automatic release: says so plainly. */
function ConcernForm({
  invoiceId,
  escrowAddress,
  milestone,
  sender,
  autoReleaseLabel,
}: {
  invoiceId: string;
  escrowAddress: string;
  milestone: OnChainMilestone;
  sender: string;
  autoReleaseLabel: string;
}) {
  const t = useTranslations("client.concern");
  const fieldId = useId();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [emailed, setEmailed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(concernKey(escrowAddress, milestone.index));
      if (saved) {
        setState("sent");
        setEmailed(saved === "emailed");
      }
    } catch {}
  }, [escrowAddress, milestone.index]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) {
      setError(t("tooShort"));
      setState("error");
      return;
    }
    setState("sending");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${encodeURIComponent(invoiceId)}/concerns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneIndex: milestone.index, message: message.trim(), replyEmail: email.trim() || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; emailed?: boolean };
      if (!res.ok || !data.ok) {
        // Translate by kind of failure; the server's own message is English.
        const key = res.status === 429 ? "tooMany" : res.status === 409 ? "notWaiting" : res.status === 502 ? "network" : res.status === 400 ? "invalid" : "generic";
        throw new Error(t(`errors.${key}`));
      }
      setEmailed(Boolean(data.emailed));
      setState("sent");
      try {
        localStorage.setItem(concernKey(escrowAddress, milestone.index), data.emailed ? "emailed" : "saved");
      } catch {}
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("errors.generic"));
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      // The form is replaced by this message, so focus moves here and screen readers read it.
      <div role="status" tabIndex={-1} ref={(el) => el?.focus()} className="mt-3 rounded-[12px] outline-none border border-[rgba(86,214,139,.25)] bg-[rgba(86,214,139,.06)] px-4 py-3 text-[0.84rem] leading-6 text-[#bfeccd]">
        <p className="font-medium text-[#d9f5e2]">{t("sentTitle", { sender })}</p>
        <p className="mt-1 text-[#a9c9b4]">
          {emailed ? t("sentEmailed") : t("sentSaved")} {t("sentStill", { date: autoReleaseLabel })}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 grid gap-3 rounded-[12px] border border-white/[0.07] bg-[#0c1610] p-4" noValidate>
      <div className="grid gap-1.5">
        <label htmlFor={`${fieldId}-msg`} className="text-[0.84rem] font-medium text-[#e4ebe4]">
          {t("label")}
        </label>
        <textarea
          autoFocus
          id={`${fieldId}-msg`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={2000}
          required
          aria-invalid={state === "error" && message.trim().length < 10}
          aria-describedby={`${fieldId}-hint`}
          placeholder={t("placeholder")}
          className="w-full min-w-0 resize-y rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[0.88rem] leading-6 text-[#e4ebe4] placeholder:text-[#7f8c84] focus:border-[rgba(208,251,103,.35)] focus:outline-none"
        />
        <p id={`${fieldId}-hint`} className="text-[0.76rem] leading-5 text-[#7f8c84]">
          {t("hint", { sender, date: autoReleaseLabel })}
        </p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${fieldId}-email`} className="text-[0.84rem] font-medium text-[#e4ebe4]">
          {t.rich("emailLabel", { muted: (c) => <span className="font-normal text-[#7f8c84]">{c}</span> })}
        </label>
        <input
          id={`${fieldId}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-w-0 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[0.88rem] text-[#e4ebe4] placeholder:text-[#7f8c84] focus:border-[rgba(208,251,103,.35)] focus:outline-none"
          placeholder="you@company.com"
        />
      </div>
      {state === "error" && error ? (
        <p role="alert" className="text-[0.82rem] text-[#f3c2c2]">
          {error}
        </p>
      ) : null}
      <div>
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex h-10 items-center gap-2 rounded-[12px] border border-white/[0.1] bg-white/[0.06] px-4 text-[0.88rem] font-medium text-[#f1f5ef] transition hover:bg-white/[0.1] disabled:cursor-wait disabled:opacity-70"
        >
          {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {state === "sending" ? t("sending") : t("send", { sender })}
        </button>
      </div>
    </form>
  );
}
