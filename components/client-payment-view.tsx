"use client";
import { ARC, ARC_LABEL, EURC_SUPPORTED, PAYMENTS_AVAILABLE } from "@/lib/arc-network";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Loader2, ShieldCheck, TriangleAlert, Wallet } from "lucide-react";
import { callPublicRpc } from "@/lib/public-rpc";
import type { RemoteInvoiceDraftRow } from "@/lib/types";
import { connectArcWallet, friendlyWalletError } from "@/lib/arc-wallet";

// The Ethereum toolkit (viem and its cryptography) loads on first use, not with the page.
const loadChain = () => import("@/lib/escrow-client");
import {
  ClientPageShell,
  Card,
  Eyebrow,
  InvoiceSummary,
  StatusPill,
  StatePanel,
  formatMoney,
  shortAddress,
} from "@/components/client/client-ui";

type Step = "loading" | "not_found" | "review" | "connecting" | "creating_escrow" | "funding" | "confirming" | "paid" | "error";

const EXPLORER = ARC.explorerUrl;
const FAUCET = ARC.faucetUrl;

export function ClientPaymentView({ invoiceId }: { invoiceId: string }) {
  const [step, setStep] = useState<Step>("loading");
  const [invoice, setInvoice] = useState<RemoteInvoiceDraftRow | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [txHash, setTxHash] = useState("");
  const [escrowAddress, setEscrowAddress] = useState("");

  useEffect(() => {
    loadInvoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  async function loadInvoice() {
    // Public, read-only lookup of one invoice (limited fields). See get_public_invoice in schema.sql.
    const data = await callPublicRpc<RemoteInvoiceDraftRow>("get_public_invoice", { p_invoice_id: invoiceId });

    if (!data) {
      setStep("not_found");
      return;
    }
    setInvoice(data as RemoteInvoiceDraftRow);
    setStep("review");
  }

  async function readTokenBalance(address: string, currency: string) {
    try {
      const [{ USDC_ABI }, { getPublicClient, tokenAddressFor }] = await Promise.all([import("@/lib/escrow-abi"), loadChain()]);
      const raw = (await getPublicClient().readContract({
        address: tokenAddressFor(currency),
        abi: USDC_ABI,
        functionName: "balanceOf",
        args: [address as `0x${string}`],
      })) as bigint;
      setTokenBalance(Number(raw) / 1_000_000);
    } catch {
      setTokenBalance(null);
    }
  }

  async function connectWallet() {
    setStep("connecting");
    setMessage("");
    try {
      const account = await connectArcWallet();
      setWalletAddress(account);
      await readTokenBalance(account, invoice?.currency || "USDC");
      setStep("review");
    } catch (error) {
      setMessage(friendlyWalletError(error, "We couldn't connect your wallet. Try again."));
      setStep("error");
    }
  }

  async function payInvoice() {
    if (!invoice || !walletAddress) return;
    setStep("creating_escrow");
    setMessage("");

    try {
      const amount = invoice.amount || 0;
      const milestones = Array.isArray(invoice.milestones) ? invoice.milestones : [];
      const hasMilestones = milestones.length > 0;

      // Never fall back to the payer's wallet: that would make the client pay themselves.
      const freelancerAddr = invoice.freelancer_wallet;
      if (!freelancerAddr || !/^0x[0-9a-fA-F]{40}$/.test(freelancerAddr)) {
        throw new Error("This invoice has no payout wallet yet. Ask the sender to add one, then reopen this link.");
      }
      // If an earlier attempt already created the escrow, pick up where it stopped instead of creating a second one.
      const { createOnChainEscrow, findEscrowForInvoice, fundEscrow } = await loadChain();
      const existing = await findEscrowForInvoice(invoiceId);
      if (existing?.cancelled) {
        throw new Error("This invoice's escrow was cancelled. Ask the sender for a new payment link.");
      }
      if (existing && existing.client.toLowerCase() !== walletAddress.toLowerCase()) {
        throw new Error(`A payment for this invoice was started from another wallet (${existing.client.slice(0, 6)}…${existing.client.slice(-4)}). Switch to that wallet to finish it.`);
      }
      if (existing?.funded) {
        throw new Error("This invoice is already funded. Refresh the page to see its status; don't pay again.");
      }
      let addr = existing?.address ?? "";
      if (!addr) {
        const created = await createOnChainEscrow({
          invoiceId,
          freelancerAddress: freelancerAddr,
          totalAmountUSDC: amount,
          milestoneTitles: hasMilestones
            ? milestones.map((m: { title?: string }, i: number) => m.title || `Milestone ${i + 1}`)
            : ["Full payment"],
          milestoneAmountsUSDC: hasMilestones
            ? milestones.map((m: { amount?: string | number }) => parseFloat(String(m.amount || 0)))
            : [amount],
          disputeWindowDays: 7,
          currency: invoice.currency === "EURC" ? "EURC" : "USDC",
        });
        addr = created.escrowAddress;
      }

      setEscrowAddress(addr);
      setStep("funding");

      const fundTx = await fundEscrow(addr);
      setTxHash(fundTx);

      // Ask the server to verify the escrow on-chain and record it. The server also
      // sends the payment emails, using addresses from the database.
      setStep("confirming");
      let confirmed = false;
      for (let attempt = 0; attempt < 3 && !confirmed; attempt++) {
        try {
          const res = await fetch(`/api/invoices/${encodeURIComponent(invoiceId)}/confirm-funding`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ txHash: fundTx }),
          });
          confirmed = res.ok;
        } catch {}
        if (!confirmed) await new Promise((r) => setTimeout(r, 1500));
      }
      if (!confirmed) {
        throw new Error(
          "Your payment is safely in escrow on Arc, but Stablelane couldn't confirm it yet. Refresh this page in a minute; don't pay again.",
        );
      }

      // Push notification to localStorage for the workspace owner's bell
      try {
        const existingNotifs = JSON.parse(localStorage.getItem("stablelane_notifications") || "[]");
        const notif = {
          id: `notif_${Date.now()}`,
          type: "payment",
          title: "Escrow funded",
          detail: `${invoice.client_name} locked ${invoice.amount} ${invoice.currency} into escrow for "${invoice.title}"`,
          href: `/app/invoices/${invoiceId}`,
          read: false,
          createdAt: new Date().toISOString(),
          amount: String(invoice.amount),
          currency: invoice.currency,
        };
        localStorage.setItem("stablelane_notifications", JSON.stringify([notif, ...existingNotifs.slice(0, 49)]));
      } catch {}

      setStep("paid");
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      // Our own messages are already written for the payer; wallet and contract errors get translated.
      const ours = /payout wallet|safely in escrow|escrow was cancelled|another wallet|already funded/.test(raw);
      setMessage(ours ? raw : friendlyWalletError(error, "The payment didn't go through, and the invoice amount wasn't moved. Try again."));
      setStep("error");
    }
  }

  if (step === "loading") {
    return (
      <ClientPageShell>
        <StatePanel tone="loading" title="Loading invoice" detail="Fetching the latest details." />
      </ClientPageShell>
    );
  }

  if (step === "not_found" || !invoice) {
    return (
      <ClientPageShell>
        <StatePanel
          tone="empty"
          title="We couldn't find this invoice"
          detail="The link may be incomplete or the invoice was withdrawn. Ask the sender for a fresh payment link."
        />
      </ClientPageShell>
    );
  }

  const currency = invoice.currency || "USDC";
  const amount = invoice.amount || 0;
  const alreadyFunded = invoice.status === "In escrow" || invoice.status === "Completed";
  const settled = step === "paid" || alreadyFunded;
  const insufficient = walletAddress !== null && tokenBalance !== null && tokenBalance < amount;
  const busy = step === "connecting" || step === "creating_escrow" || step === "funding" || step === "confirming";

  const statusPill = settled
    ? invoice.status === "Completed"
      ? <StatusPill tone="success">Paid</StatusPill>
      : <StatusPill tone="success">In escrow</StatusPill>
    : <StatusPill tone="info">Awaiting payment</StatusPill>;

  return (
    <ClientPageShell>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <InvoiceSummary invoice={invoice} status={statusPill} />

        <div id="pay" className="scroll-mt-6 lg:sticky lg:top-6">
          {settled ? (
            <SettledCard
              invoiceId={invoiceId}
              invoice={invoice}
              justPaid={step === "paid"}
              escrowAddress={escrowAddress || invoice.escrow_address || ""}
              txHash={txHash || invoice.funding_tx_hash || ""}
            />
          ) : !PAYMENTS_AVAILABLE || (currency === "EURC" && !EURC_SUPPORTED) ? (
            <Card className="p-6">
              <Eyebrow>Pay this invoice</Eyebrow>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="num text-[2rem] font-medium leading-none text-[#f1f5ef]">{formatMoney(amount)}</span>
                <span className="num text-[0.85rem] text-[#8d9a92]">{currency}</span>
              </div>
              <p className="mt-3 text-[0.88rem] leading-6 text-[#c3cec6]">
                {currency === "EURC" && PAYMENTS_AVAILABLE
                  ? `EURC payments aren't open on ${ARC_LABEL} yet. Ask the sender to reissue this invoice in USDC.`
                  : `Online payment for this invoice isn't open on ${ARC_LABEL} yet. The sender will let you know when it is.`}
              </p>
            </Card>
          ) : (
            <Card className="p-6">
              <Eyebrow>Pay this invoice</Eyebrow>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="num text-[2rem] font-medium leading-none text-[#f1f5ef]">{formatMoney(amount)}</span>
                <span className="num text-[0.85rem] text-[#8d9a92]">{currency}</span>
              </div>
              <p className="mt-2 text-[0.86rem] leading-6 text-[#8d9a92]">
                Paid in {currency} on {ARC_LABEL} into an escrow contract. The sender requests each milestone as it's delivered. It's released when you approve it, or automatically if you don't dispute it within 7 days.
              </p>

              <ol className="mt-5 grid gap-2.5" aria-label="Payment steps">
                <StepRow n={1} label="Connect your wallet" state={walletAddress ? "done" : step === "connecting" ? "active" : "todo"} />
                <StepRow n={2} label="Create the escrow" state={stepState(step, "creating_escrow", ["funding", "confirming"])} />
                <StepRow n={3} label={`Lock ${currency} in escrow`} state={stepState(step, "funding", ["confirming"])} />
                <StepRow n={4} label="Confirm on Arc" state={stepState(step, "confirming", [])} />
              </ol>

              {walletAddress ? (
                <div className="mt-5 rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[0.84rem]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[#8d9a92]">
                      <Wallet className="size-4" aria-hidden /> Wallet
                    </span>
                    <span className="mono text-[#e4ebe4]">{shortAddress(walletAddress)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="text-[#8d9a92]">Balance</span>
                    <span className={`num ${insufficient ? "text-[#f5b37a]" : "text-[#e4ebe4]"}`}>
                      {tokenBalance === null ? "—" : `${formatMoney(tokenBalance)} ${currency}`}
                    </span>
                  </div>
                </div>
              ) : null}

              {insufficient ? (
                <div className="mt-3 flex gap-2.5 rounded-[12px] border border-[rgba(245,179,122,.25)] bg-[rgba(245,179,122,.06)] px-4 py-3 text-[0.84rem] leading-6 text-[#f1d2b4]">
                  <TriangleAlert className="mt-1 size-4 shrink-0 text-[#f5b37a]" aria-hidden />
                  <span>
                    You need {formatMoney(amount - (tokenBalance ?? 0))} more {currency} in this wallet.{" "}
                    {FAUCET ? (
                      <>
                        <a href={FAUCET} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#f5b37a] underline underline-offset-2">
                          Get testnet {currency}
                        </a>
                        , then check again.
                      </>
                    ) : (
                      "Add funds, then check again."
                    )}
                  </span>
                </div>
              ) : null}

              <div className="mt-5 grid gap-2">
                {!walletAddress ? (
                  <PrimaryButton onClick={connectWallet} disabled={busy}>
                    {step === "connecting" ? <><Loader2 className="size-4 animate-spin" aria-hidden /> Waiting for your wallet…</> : "Connect wallet"}
                  </PrimaryButton>
                ) : insufficient ? (
                  <PrimaryButton onClick={() => readTokenBalance(walletAddress, currency)} disabled={busy}>
                    Check balance again
                  </PrimaryButton>
                ) : (
                  <PrimaryButton onClick={payInvoice} disabled={busy}>
                    {busy ? (
                      <><Loader2 className="size-4 animate-spin" aria-hidden /> {busyLabel(step)}</>
                    ) : (
                      `Pay ${formatMoney(amount)} ${currency}`
                    )}
                  </PrimaryButton>
                )}
              </div>

              {busy && step !== "connecting" ? (
                <p className="mt-3 text-center text-[0.8rem] text-[#8d9a92]" role="status">
                  Approve each request in your wallet and keep this page open.
                </p>
              ) : null}

              {step === "error" && message ? (
                <div role="alert" className="mt-3 flex gap-2.5 rounded-[12px] border border-[rgba(255,120,120,.22)] bg-[rgba(255,120,120,.06)] px-4 py-3 text-[0.84rem] leading-6 text-[#f3c2c2]">
                  <TriangleAlert className="mt-1 size-4 shrink-0 text-[#ff8a8a]" aria-hidden />
                  <span>{message}</span>
                </div>
              ) : null}

              <div className="mt-5 flex items-start gap-2.5 border-t border-white/[0.06] pt-4 text-[0.8rem] leading-5 text-[#7d8a82]">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--accent)]" aria-hidden />
                <span>Funds sit in a smart contract, not with Stablelane. Each milestone has a 7-day window to raise a dispute.</span>
              </div>
            </Card>
          )}
        </div>
      </div>

      {!settled ? (
        <div className="glass-bar fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.08] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[0.72rem] text-[#7d8a82]">Amount due</div>
              <div className="num truncate text-[1.05rem] text-[#f1f5ef]">
                {formatMoney(amount)} <span className="text-[0.75rem] text-[#8d9a92]">{currency}</span>
              </div>
            </div>
            <a
              href="#pay"
              className="inline-flex h-11 shrink-0 items-center rounded-[12px] bg-[var(--accent)] px-5 text-[0.92rem] font-semibold text-[#08100b]"
            >
              {walletAddress ? "Review & pay" : "Pay now"}
            </a>
          </div>
        </div>
      ) : null}
      {!settled ? <div className="h-16 lg:hidden" aria-hidden /> : null}
    </ClientPageShell>
  );
}

function stepState(current: Step, active: Step, after: Step[]): "todo" | "active" | "done" {
  if (current === active) return "active";
  if (after.includes(current) || current === "paid") return "done";
  return "todo";
}

function busyLabel(step: Step) {
  if (step === "creating_escrow") return "Creating escrow…";
  if (step === "funding") return "Locking funds…";
  if (step === "confirming") return "Confirming on Arc…";
  return "Working…";
}

function StepRow({ n, label, state }: { n: number; label: string; state: "todo" | "active" | "done" }) {
  return (
    <li className="flex items-center gap-3 text-[0.88rem]">
      <span
        className={
          "flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.72rem] font-semibold " +
          (state === "done"
            ? "border-transparent bg-[var(--accent)] text-[#08100b]"
            : state === "active"
              ? "border-[rgba(208,251,103,.5)] text-[var(--accent)]"
              : "border-white/[0.1] text-[#6f7d74]")
        }
        aria-hidden
      >
        {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : state === "active" ? <Loader2 className="size-3.5 animate-spin" /> : n}
      </span>
      <span className={state === "todo" ? "text-[#8d9a92]" : "text-[#e4ebe4]"}>{label}</span>
      <span className="sr-only">{state === "done" ? "(done)" : state === "active" ? "(in progress)" : ""}</span>
    </li>
  );
}

function PrimaryButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--accent)] px-5 text-[0.95rem] font-semibold text-[#08100b] shadow-[0_8px_30px_rgba(208,251,103,.18)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(208,251,103,.6)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08100b] disabled:cursor-wait disabled:opacity-70"
    >
      {children}
    </button>
  );
}

function SettledCard({
  invoiceId,
  invoice,
  justPaid,
  escrowAddress,
  txHash,
}: {
  invoiceId: string;
  invoice: RemoteInvoiceDraftRow;
  justPaid: boolean;
  escrowAddress: string;
  txHash: string;
}) {
  const completed = invoice.status === "Completed";
  return (
    <Card className="p-6">
      <span className="flex size-11 items-center justify-center rounded-full bg-[rgba(208,251,103,.12)] text-[var(--accent)]">
        <Check className="size-5" strokeWidth={2.5} aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-[1.9rem] leading-[1.05] tracking-[-0.03em] text-[#f1f5ef]">
        {completed ? "Paid in full" : justPaid ? "Payment locked in escrow" : "Already funded"}
      </h2>
      <p className="mt-2 text-[0.88rem] leading-6 text-[#8d9a92]">
        {completed
          ? "Every milestone on this invoice has been released. There's nothing left to pay."
          : `${formatMoney(invoice.amount || 0)} ${invoice.currency || "USDC"} is held in escrow on Arc. Each milestone is released to the sender once you approve it, or automatically 7 days after they request it.`}
      </p>
      {!completed ? (
        <Link
          href={`/invoice/${invoiceId}`}
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[0.9rem] font-semibold text-[#08100b] transition hover:brightness-105"
        >
          Review milestones
        </Link>
      ) : null}
      {escrowAddress || txHash ? (
        <div className="mt-5 grid gap-2">
          {escrowAddress ? (
            <ExplorerLink href={`${EXPLORER}/address/${escrowAddress}`} label="Escrow contract" value={shortAddress(escrowAddress)} />
          ) : null}
          {txHash ? <ExplorerLink href={`${EXPLORER}/tx/${txHash}`} label="Funding transaction" value={shortAddress(txHash)} /> : null}
        </div>
      ) : null}
    </Card>
  );
}

function ExplorerLink({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[0.84rem] transition hover:border-white/[0.14]"
    >
      <span className="text-[#8d9a92]">{label}</span>
      <span className="flex items-center gap-1.5 mono text-[#e4ebe4]">
        {value}
        <ArrowUpRight className="size-3.5 text-[#6f7d74] transition group-hover:text-[var(--accent)]" aria-hidden />
      </span>
    </a>
  );
}
