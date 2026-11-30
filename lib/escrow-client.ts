"use client";

import { createWalletClient, createPublicClient, custom, http, parseUnits, type Hash } from "viem";
import { FACTORY_ABI, ESCROW_ABI, USDC_ABI } from "@/lib/escrow-abi";

const ARC_RPC_URL = process.env.NEXT_PUBLIC_ARC_RPC_URL || "https://rpc.testnet.arc.io";
const ARC_EXPLORER_URL = process.env.NEXT_PUBLIC_ARC_EXPLORER_URL || "https://explorer.testnet.arc.io";

// Arc testnet chain definition
export const arcTestnet = {
  id: 5042002,
  name: "Arc Testnet",
  network: "arc-testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 6 },
  rpcUrls: {
    default: { http: [ARC_RPC_URL] },
    public: { http: [ARC_RPC_URL] },
  },
  blockExplorers: {
    default: { name: "Arc Explorer", url: ARC_EXPLORER_URL },
  },
} as const;

const FACTORY_ADDRESS = (process.env.NEXT_PUBLIC_TESTNET_ESCROW_FACTORY_ADDRESS || "") as `0x${string}`;
const ROUTER_ADDRESS = (process.env.NEXT_PUBLIC_TESTNET_ESCROW_ROUTER_ADDRESS || "") as `0x${string}`;
const USDC_ADDRESS = (process.env.NEXT_PUBLIC_ARC_TESTNET_USDC || "0x3600000000000000000000000000000000000000") as `0x${string}`;

const EURC_ADDRESS = (process.env.NEXT_PUBLIC_ARC_TESTNET_EURC || "0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a") as `0x${string}`;

export { FACTORY_ADDRESS, ROUTER_ADDRESS, USDC_ADDRESS, EURC_ADDRESS };

export type StableCurrency = "USDC" | "EURC";

/** ERC-20 token contract for an invoice currency on Arc testnet (both use 6 decimals). */
export function tokenAddressFor(currency: string | null | undefined): `0x${string}` {
  return currency === "EURC" ? EURC_ADDRESS : USDC_ADDRESS;
}

/**
 * Payouts go straight to the freelancer's wallet unless the split router is explicitly enabled.
 *
 * The deployed SplitPayoutRouter only pays recipients from a split template. With no template it
 * forwards the whole release to the router deployer's address instead of the freelancer (verified
 * by running the deployed bytecode locally, 2026-11-30). Nothing in the app creates templates yet,
 * so routing through it would misdirect every payout. Turn this on only once templates are created
 * per freelancer and covered by tests.
 */
export const SPLIT_ROUTER_ENABLED = process.env.NEXT_PUBLIC_ENABLE_SPLIT_ROUTER === "true";

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getProvider(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { ethereum?: EthereumProvider }).ethereum || null;
}

export function getPublicClient() {
  return createPublicClient({
    chain: arcTestnet,
    transport: http(ARC_RPC_URL),
  });
}

export function getWalletClient() {
  const provider = getProvider();
  if (!provider) return null;
  return createWalletClient({
    chain: arcTestnet,
    transport: custom(provider),
  });
}

export async function getConnectedAddress(): Promise<string | null> {
  const wallet = getWalletClient();
  if (!wallet) return null;
  try {
    const [address] = await wallet.getAddresses();
    return address || null;
  } catch {
    return null;
  }
}

/**
 * Create an on-chain escrow for a Stablelane invoice.
 * Client must have USDC approved and a connected wallet.
 */
export async function createOnChainEscrow({
  invoiceId,
  freelancerAddress,
  totalAmountUSDC,
  milestoneTitles,
  milestoneAmountsUSDC,
  disputeWindowDays = 7,
  useRouter = SPLIT_ROUTER_ENABLED,
  currency = "USDC",
}: {
  currency?: StableCurrency;
  invoiceId: string;
  freelancerAddress: string;
  totalAmountUSDC: number;
  milestoneTitles: string[];
  milestoneAmountsUSDC: number[];
  disputeWindowDays?: number;
  useRouter?: boolean;
}): Promise<{ txHash: Hash; escrowAddress: string }> {
  const wallet = getWalletClient();
  const publicClient = getPublicClient();
  if (!wallet) throw new Error("No wallet connected.");

  const [account] = await wallet.getAddresses();
  if (!account) throw new Error("No account found.");
  if (!FACTORY_ADDRESS) throw new Error("Escrow factory address not configured.");

  const token = tokenAddressFor(currency);
  const toUnits = (amount: number) => parseUnits(amount.toString(), 6);
  const totalUnits = toUnits(totalAmountUSDC);
  const milestoneUnits = milestoneAmountsUSDC.map(toUnits);
  const routerAddr = (useRouter && ROUTER_ADDRESS) ? ROUTER_ADDRESS : "0x0000000000000000000000000000000000000000" as `0x${string}`;

  // Step 1: Approve USDC spend
  const allowance = await publicClient.readContract({
    address: token,
    abi: USDC_ABI,
    functionName: "allowance",
    args: [account, FACTORY_ADDRESS],
  });

  if (BigInt(allowance as bigint) < totalUnits) {
    const approveTx = await wallet.writeContract({
      address: token,
      abi: USDC_ABI,
      functionName: "approve",
      args: [FACTORY_ADDRESS, totalUnits],
      account,
    });
    await publicClient.waitForTransactionReceipt({ hash: approveTx });
  }

  // Step 2: Create escrow via factory
  const createTx = await wallet.writeContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: "createEscrow",
    args: [
      token,
      freelancerAddress as `0x${string}`,
      routerAddr,
      totalUnits,
      BigInt(disputeWindowDays),
      invoiceId,
      milestoneTitles,
      milestoneUnits,
    ],
    account,
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: createTx });

  // Step 3: Read escrow address from factory
  const escrowAddress = await publicClient.readContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: "getEscrowByInvoice",
    args: [invoiceId],
  }) as string;

  return { txHash: createTx, escrowAddress };
}

/**
 * Fund an existing escrow (client deposits USDC).
 */
export async function fundEscrow(escrowAddress: string): Promise<Hash> {
  const wallet = getWalletClient();
  const publicClient = getPublicClient();
  if (!wallet) throw new Error("No wallet connected.");

  const [account] = await wallet.getAddresses();
  const addr = escrowAddress as `0x${string}`;

  // Get total amount to approve
  const totalAmount = await publicClient.readContract({
    address: addr,
    abi: ESCROW_ABI,
    functionName: "totalAmount",
  }) as bigint;

  // Approve the escrow's own token (USDC or EURC)
  const token = (await publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "token" })) as `0x${string}`;
  const approveTx = await wallet.writeContract({
    address: token,
    abi: USDC_ABI,
    functionName: "approve",
    args: [addr, totalAmount],
    account,
  });
  await publicClient.waitForTransactionReceipt({ hash: approveTx });

  // Fund
  const fundTx = await wallet.writeContract({
    address: addr,
    abi: ESCROW_ABI,
    functionName: "fund",
    args: [],
    account,
  });
  await publicClient.waitForTransactionReceipt({ hash: fundTx });
  return fundTx;
}

/**
 * Approve a milestone release (client action).
 */
export async function approveMilestone(escrowAddress: string, milestoneIndex: number): Promise<Hash> {
  const wallet = getWalletClient();
  const publicClient = getPublicClient();
  if (!wallet) throw new Error("No wallet connected.");
  const [account] = await wallet.getAddresses();

  const tx = await wallet.writeContract({
    address: escrowAddress as `0x${string}`,
    abi: ESCROW_ABI,
    functionName: "approveMilestone",
    args: [BigInt(milestoneIndex)],
    account,
  });
  await publicClient.waitForTransactionReceipt({ hash: tx });
  return tx;
}

/**
 * Request a milestone release (freelancer action).
 */
export async function requestMilestoneRelease(escrowAddress: string, milestoneIndex: number): Promise<Hash> {
  const wallet = getWalletClient();
  const publicClient = getPublicClient();
  if (!wallet) throw new Error("No wallet connected.");
  const [account] = await wallet.getAddresses();

  const tx = await wallet.writeContract({
    address: escrowAddress as `0x${string}`,
    abi: ESCROW_ABI,
    functionName: "requestRelease",
    args: [BigInt(milestoneIndex)],
    account,
  });
  await publicClient.waitForTransactionReceipt({ hash: tx });
  return tx;
}

/**
 * Read escrow state from chain.
 */
export async function readEscrowState(escrowAddress: string) {
  const publicClient = getPublicClient();
  const addr = escrowAddress as `0x${string}`;

  const [funded, totalAmount, totalReleased, isFullyReleased, balance] = await Promise.all([
    publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "funded" }),
    publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "totalAmount" }),
    publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "totalReleased" }),
    publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "isFullyReleased" }),
    publicClient.readContract({ address: addr, abi: ESCROW_ABI, functionName: "getBalance" }),
  ]);

  return {
    funded: funded as boolean,
    totalAmount: totalAmount as bigint,
    totalReleased: totalReleased as bigint,
    isFullyReleased: isFullyReleased as boolean,
    balance: balance as bigint,
  };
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

/** Everything a client needs to review an escrow, read directly from Arc. */
export async function readEscrowSnapshot(escrowAddress: string): Promise<EscrowSnapshot> {
  const publicClient = getPublicClient();
  const address = escrowAddress as `0x${string}`;
  const read = <T,>(functionName: string, args: readonly unknown[] = []) =>
    publicClient.readContract({ address, abi: ESCROW_ABI, functionName: functionName as never, args: args as never }) as Promise<T>;

  const [client, freelancer, router, disputeWindow, cancelled, funded, count] = await Promise.all([
    read<string>("client"),
    read<string>("freelancer"),
    read<string>("router"),
    read<bigint>("disputeWindow"),
    read<boolean>("cancelled"),
    read<boolean>("funded"),
    read<bigint>("getMilestoneCount"),
  ]);

  const milestones = await Promise.all(
    Array.from({ length: Number(count) }, async (_, index) => {
      const [title, amount, status, requestedAt] = await read<readonly [string, bigint, number, bigint]>("getMilestone", [BigInt(index)]);
      return { index, title, amount, status: Number(status), requestedAt: Number(requestedAt) };
    }),
  );

  return { client, freelancer, router, disputeWindowSeconds: Number(disputeWindow), cancelled, funded, milestones };
}

/**
 * Ask the browser wallet for an account and make sure it's on Arc testnet,
 * adding the network if the wallet doesn't know it yet. Returns the account address.
 */
export async function connectArcWallet(): Promise<string> {
  const provider = getProvider();
  if (!provider) throw new Error("No wallet found in this browser. Install MetaMask, Rabby or OKX Wallet, then try again.");

  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  if (!accounts?.[0]) throw new Error("Your wallet didn't share an account. Unlock it and try again.");

  const chainId = `0x${arcTestnet.id.toString(16)}`;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
  } catch {
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId,
          chainName: arcTestnet.name,
          nativeCurrency: arcTestnet.nativeCurrency,
          rpcUrls: arcTestnet.rpcUrls.default.http,
          blockExplorerUrls: [arcTestnet.blockExplorers.default.url],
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

/** The escrow already registered for an invoice, or null. Used to resume a payment that stopped halfway. */
export async function findEscrowForInvoice(invoiceId: string): Promise<{ address: string; client: string; funded: boolean; cancelled: boolean } | null> {
  if (!FACTORY_ADDRESS) return null;
  const publicClient = getPublicClient();
  const address = (await publicClient.readContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: "getEscrowByInvoice",
    args: [invoiceId],
  })) as string;
  if (!address || /^0x0{40}$/i.test(address)) return null;
  const escrow = address as `0x${string}`;
  const [client, funded, cancelled] = await Promise.all([
    publicClient.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "client" }) as Promise<string>,
    publicClient.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "funded" }) as Promise<boolean>,
    publicClient.readContract({ address: escrow, abi: ESCROW_ABI, functionName: "cancelled" }) as Promise<boolean>,
  ]);
  return { address, client, funded, cancelled };
}
