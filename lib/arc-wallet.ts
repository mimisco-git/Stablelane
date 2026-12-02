"use client";

/**
 * Small, dependency-free wallet helpers and escrow types. Kept apart from lib/escrow-client.ts
 * (which pulls in viem and its cryptography) so pages can show escrow state and connect a wallet
 * without downloading the full Ethereum toolkit up front.
 */
import { ARC } from "@/lib/arc-network";

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getProvider(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { ethereum?: EthereumProvider }).ethereum || null;
}

/** Milestone status codes used by the deployed escrow contract. */
export const MILESTONE_STATUS = { Pending: 0, Requested: 1, Released: 2 } as const;

export type OnChainMilestone = {
  index: number;
  title: string;
  amount: bigint;
  status: number;
  /** Unix seconds when the freelancer requested release; 0 if not requested. */
  requestedAt: number;
};

export type EscrowSnapshot = {
  client: string;
  freelancer: string;
  router: string;
  disputeWindowSeconds: number;
  cancelled: boolean;
  funded: boolean;
  milestones: OnChainMilestone[];
};

/**
 * Ask the browser wallet for an account and make sure it's on Arc testnet,
 * adding the network if the wallet doesn't know it yet. Returns the account address.
 */
export async function connectArcWallet(): Promise<string> {
  const provider = getProvider();
  if (!provider) throw new Error("No wallet found in this browser. Install MetaMask, Rabby or OKX Wallet, then try again.");

  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  if (!accounts?.[0]) throw new Error("Your wallet didn't share an account. Unlock it and try again.");

  const chainId = `0x${ARC.chainId.toString(16)}`;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
  } catch {
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId,
          chainName: ARC.chainName,
          nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 6 },
          rpcUrls: [ARC.rpcUrl],
          blockExplorerUrls: [ARC.explorerUrl],
        },
      ],
    });
  }
  return accounts[0];
}

/** Turns wallet and contract errors into a sentence a client can act on. */
export function friendlyWalletError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/user (rejected|denied)|rejected the request|cancell?ed/i.test(raw)) return "You cancelled the request in your wallet. Nothing changed.";
  if (/Not client/i.test(raw)) return "Only the wallet that paid this invoice can do this. Switch to that wallet and try again.";
  if (/insufficient funds|exceeds balance/i.test(raw)) return "Your wallet doesn't have enough funds to cover this transaction.";
  if (/No wallet found|didn't share an account/i.test(raw)) return raw;
  return fallback;
}


/** The kind of wallet/contract error, for pages that translate their own messages. */
export type WalletErrorKey = "cancelled" | "notClient" | "insufficient" | "noWallet" | "noAccount";

export function walletErrorKey(error: unknown): WalletErrorKey | null {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/user (rejected|denied)|rejected the request|cancell?ed/i.test(raw)) return "cancelled";
  if (/Not client/i.test(raw)) return "notClient";
  if (/insufficient funds|exceeds balance/i.test(raw)) return "insufficient";
  if (/No wallet found/i.test(raw)) return "noWallet";
  if (/didn't share an account/i.test(raw)) return "noAccount";
  return null;
}
