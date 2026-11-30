import { createPublicClient, defineChain, http } from "viem";

/** Server-side Arc connection shared by API routes that verify on-chain state. */
const chainId = Number(process.env.NEXT_PUBLIC_ARC_CHAIN_ID || 5042002);
export const ARC_RPC_URL = process.env.ARC_RPC_URL || process.env.NEXT_PUBLIC_ARC_RPC_URL || "https://rpc.testnet.arc.io";
export const ESCROW_FACTORY = process.env.NEXT_PUBLIC_TESTNET_ESCROW_FACTORY_ADDRESS || "";

const arc = defineChain({
  id: chainId,
  name: "Arc",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: { default: { http: [ARC_RPC_URL] } },
});

export function arcClient() {
  return createPublicClient({ chain: arc, transport: http(ARC_RPC_URL) });
}

/** Milestone status codes used by the deployed escrow contract. */
export const MILESTONE_REQUESTED = 1;
