"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { readWalletHint, shortWallet, writeAccessMode, writeWalletHint, writePreviewAccessEnabled } from "@/lib/access-flow";
import Image from "next/image";
import { ArrowRight, Eye, Mail, Wallet } from "lucide-react";
import { InlineNotice } from "@/components/ui-state";

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
};

function getEthereumProvider(): EthereumProvider | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { ethereum?: EthereumProvider }).ethereum;
}

export function AppEntryPanel() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [walletHint, setWalletHint] = useState(readWalletHint());

  async function continueWithWallet() {
    const provider = getEthereumProvider();
    if (!provider) {
      setMessage("No wallet was detected in this browser. You can still continue with email or preview mode.");
      return;
    }

    setBusy(true);

    setMessage("");

    try {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      const selected = accounts?.[0] || "";
      if (!selected) {
        throw new Error("No wallet account was returned.");
      }

      writeAccessMode("wallet");
      writePreviewAccessEnabled(false);
      writeWalletHint(selected);
      setWalletHint(selected);
      setMessage("Wallet connected. You can keep using the workspace now and add email later if you want synced account access.");
      setTimeout(() => router.push("/app"), 500);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Wallet connection failed.";
      setMessage(detail);
    } finally {
      setBusy(false);
    }
  }

  async function continueWithEmail() {
    writeAccessMode("email");
    writePreviewAccessEnabled(false);
    router.push("/auth");
  }

  async function continueInPreview() {
    writeAccessMode("preview");
    writePreviewAccessEnabled(true);
    router.push("/app");
  }

  const walletFailed = /no wallet|failed|rejected|denied/i.test(message);

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <Link href="/" className="mb-10 inline-flex items-center gap-2.5">
        <span className="relative size-9 overflow-hidden rounded-[12px] border border-white/10 bg-[#0c1610]">
          <Image src="/brand/stablelane-mark.svg" alt="" fill className="object-cover" priority />
        </span>
        <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-[#f1f5ef]">
          Stablelane<span className="text-[var(--accent)]">.</span>
        </span>
      </Link>

      <h1 className="font-display text-[clamp(2.2rem,5vw,2.9rem)] leading-[1] tracking-[-0.04em] text-[#f1f5ef]">
        How do you want to continue?
      </h1>
      <p className="mt-3 text-[0.95rem] leading-7 text-[#8d9a92]">
        Pick one to start. You can add the others later from Settings.
      </p>

      <div className="mt-8 grid gap-3">
        <Choice
          icon={<Mail />}
          title="Continue with email"
          detail="Your invoices, clients and escrows are saved to your account and synced across devices."
          badge="Recommended"
          onClick={continueWithEmail}
        />
        <Choice
          icon={<Wallet />}
          title={busy ? "Waiting for your wallet…" : "Continue with wallet"}
          detail={
            walletHint
              ? `Last used: ${shortWallet(walletHint)}. Connect to fund escrows and release payments on Arc.`
              : "Connect MetaMask, Rabby or another browser wallet to fund escrows and release payments on Arc."
          }
          onClick={continueWithWallet}
          disabled={busy}
        />
        <Choice
          icon={<Eye />}
          title="Look around first"
          detail="Explore the workspace in preview mode. Nothing is saved to an account."
          onClick={continueInPreview}
        />
      </div>

      {message ? (
        <div className="mt-4" role="status">
          <InlineNotice title={walletFailed ? "Wallet not connected" : "Wallet connected"} detail={message} tone={walletFailed ? "warning" : "success"} />
        </div>
      ) : null}

      <p className="mt-8 text-[0.86rem] text-[#6f7d74]">
        Already have an account?{" "}
        <Link href="/auth" className="font-semibold text-[#e4ebe4] underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

function Choice({
  icon,
  title,
  detail,
  badge,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge?: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-start gap-4 rounded-[16px] border border-white/[0.08] bg-white/[0.025] p-5 text-left transition hover:border-[rgba(201,255,96,.3)] hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(201,255,96,.5)] disabled:cursor-wait disabled:opacity-70"
    >
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0c1610] text-[var(--accent)] [&_svg]:size-[18px]">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[1rem] font-semibold text-[#f1f5ef]">{title}</span>
          {badge ? (
            <span className="rounded-full bg-[rgba(201,255,96,.1)] px-2 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
              {badge}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-[0.86rem] leading-6 text-[#8d9a92]">{detail}</span>
      </span>
      <ArrowRight className="mt-3 size-4 shrink-0 text-[#4c5951] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" aria-hidden />
    </button>
  );
}
