"use client";
import { ARC_LABEL } from "@/lib/arc-network";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { siteConfig } from "@/lib/site";
import { useAppEnvironment } from "@/lib/use-app-environment";
import { LoadingState, InlineNotice } from "@/components/ui-state";

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
};

function shortAddress(value: string) {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function toHexChainId(id: number) {
  return `0x${id.toString(16)}`;
}

function getEthereumProvider(): EthereumProvider | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { ethereum?: EthereumProvider }).ethereum;
}

export function WalletConnectPanel() {
  const [checking, setChecking] = useState(true);
  const [walletAddress, setWalletAddress] = useState("");
  const [chainId, setChainId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const { ready, network, environment } = useAppEnvironment();
  const installed = Boolean(getEthereumProvider());
  const onExpectedNetwork = chainId === network.chainId;

  useEffect(() => {
    let mounted = true;

    async function syncWallet() {
      const provider = getEthereumProvider();
      if (!provider) {
        if (mounted) setChecking(false);
        return;
      }

      try {
        const accounts = (await provider.request({ method: "eth_accounts" })) as string[];
        const currentChain = (await provider.request({ method: "eth_chainId" })) as string;
        if (!mounted) return;
        setWalletAddress(accounts?.[0] || "");
        setChainId(currentChain ? parseInt(currentChain, 16) : null);
      } catch {
        if (mounted) setMessage("Wallet status could not be read right now.");
      } finally {
        if (mounted) setChecking(false);
      }
    }

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = (args[0] as string[]) || [];
      setWalletAddress(accounts[0] || "");
    };
    const handleChainChanged = (value: unknown) => {
      const parsed = typeof value === "string" ? parseInt(value, 16) : null;
      setChainId(parsed);
    };

    syncWallet();

    getEthereumProvider()?.on?.("accountsChanged", handleAccountsChanged);
    getEthereumProvider()?.on?.("chainChanged", handleChainChanged);

    return () => {
      mounted = false;
      getEthereumProvider()?.removeListener?.("accountsChanged", handleAccountsChanged);
      getEthereumProvider()?.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  async function connectWallet() {
    const provider = getEthereumProvider();
    if (!provider) return;
    setBusy(true);
    setMessage("");
    try {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      setWalletAddress(accounts?.[0] || "");
      const currentChain = (await provider.request({ method: "eth_chainId" })) as string;
      setChainId(currentChain ? parseInt(currentChain, 16) : null);
      setMessage("Wallet connected.");
    } catch {
      setMessage("Wallet connection was cancelled or failed.");
    } finally {
      setBusy(false);
    }
  }

  async function switchNetwork() {
    const provider = getEthereumProvider();
    if (!provider) return;
    setBusy(true);
    setMessage("");
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: toHexChainId(network.chainId) }],
      });
      setChainId(network.chainId);
      setMessage("Selected environment is now active in your wallet.");
    } catch {
      try {
        await provider.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: toHexChainId(network.chainId),
              chainName: `${ARC_LABEL}`,
              nativeCurrency: {
                name: network.gasToken,
                symbol: network.gasToken,
                decimals: 6,
              },
              rpcUrls: [network.rpcUrl],
              blockExplorerUrls: [network.explorerUrl],
            },
          ],
        });
        setChainId(network.chainId);
        setMessage("Selected environment was added to your wallet.");
      } catch {
        setMessage("Network switch failed. You can still keep testing the app screens.");
      }
    } finally {
      setBusy(false);
    }
  }

  const statusTitle = useMemo(() => {
    if (!installed) return "Wallet not detected";
    if (!walletAddress) return "Connect wallet when needed";
    if (!onExpectedNetwork) return "Wrong network";
    return "Wallet ready";
  }, [installed, walletAddress, onExpectedNetwork]);

  if (checking || !ready) {
    return (
      <LoadingState
        title="Checking wallet state"
        detail="Stablelane is looking for an injected wallet and the current network."
      />
    );
  }

  return (
    <section className="surface p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[0.98rem] font-semibold text-[#eef3ee]">{statusTitle}</h2>
            <StatusPill
              label={onExpectedNetwork && walletAddress ? "Ready" : network.mode === "preview" ? "Preview mode" : "Optional"}
              tone={onExpectedNetwork && walletAddress ? "done" : "neutral"}
            />
          </div>
          <p className="mt-1 max-w-2xl text-[0.82rem] leading-6 text-[#7f8c84]">
            Only needed for funding, escrow and release actions. You can work signed in with email and connect a wallet later.
          </p>
        </div>
      </div>

      <dl className="grid overflow-hidden rounded-[14px] border border-white/[0.06] bg-white/[0.015] sm:grid-cols-3">
        <div className="px-4 py-3">
          <dt className="text-[0.72rem] text-[#7f8c84]">Wallet</dt>
          <dd className="num mt-1 text-[0.86rem] text-[#eef3ee]">
            {walletAddress ? shortAddress(walletAddress) : installed ? "Not connected" : "No wallet found"}
          </dd>
        </div>
        <div className="border-t border-white/[0.06] px-4 py-3 sm:border-l sm:border-t-0">
          <dt className="text-[0.72rem] text-[#7f8c84]">Chain</dt>
          <dd className="num mt-1 text-[0.86rem] text-[#eef3ee]">
            {chainId ? chainId : network.mode === "preview" ? "Preview only" : "Unknown"}
          </dd>
        </div>
        <div className="border-t border-white/[0.06] px-4 py-3 sm:border-l sm:border-t-0">
          <dt className="text-[0.72rem] text-[#7f8c84]">Explorer</dt>
          <dd className="mt-1 text-[0.86rem]">
            <Link href={network.explorerUrl || siteConfig.arc.explorerUrl} target="_blank" rel="noopener noreferrer" className="hit-area font-medium text-[var(--accent)] hover:underline">
              Open explorer ↗
            </Link>
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        {installed && !walletAddress ? (
          <button
            type="button"
            disabled={busy}
            onClick={connectWallet}
            className="inline-flex h-9 items-center rounded-[10px] bg-[var(--accent)] px-4 text-[0.84rem] font-bold text-[#08100b] disabled:opacity-70"
          >
            {busy ? "Connecting..." : "Connect wallet"}
          </button>
        ) : null}

        {installed && walletAddress && !onExpectedNetwork && network.hasCompleteConfig ? (
          <button
            type="button"
            disabled={busy}
            onClick={switchNetwork}
            className="inline-flex h-9 items-center rounded-[10px] bg-[var(--accent)] px-4 text-[0.84rem] font-bold text-[#08100b] disabled:opacity-70"
          >
            {busy ? "Switching..." : "Switch to selected network"}
          </button>
        ) : null}

        {!installed ? (
          <Link
            href="https://metamask.io/download/"
            target="_blank" rel="noopener noreferrer"
            className="inline-flex h-9 items-center rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.84rem] font-semibold text-[#e4ebe4] transition hover:bg-white/[0.06]"
          >
            Install a wallet
          </Link>
        ) : null}

        <Link
          href="/app/settings"
          className="inline-flex h-9 items-center rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.84rem] font-semibold text-[#e4ebe4] transition hover:bg-white/[0.06]"
        >
          Open settings
        </Link>
      </div>

      {environment === "mainnet" && !network.hasCompleteConfig ? (
        <div className="mt-4">
          <InlineNotice
            title="Mainnet is in guarded mode"
            detail="This mode is available in the UI, but write actions stay limited until the mainnet RPC, chain ID, and explorer values are fully configured."
            tone="warning"
          />
        </div>
      ) : null}

      {message ? (
        <div className="mt-4">
          <InlineNotice
            title="Wallet status"
            detail={message}
            tone={onExpectedNetwork && walletAddress ? "success" : "neutral"}
          />
        </div>
      ) : null}
    </section>
  );
}
