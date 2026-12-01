import { createPublicClient, defineChain, http } from "viem";
import { ARC } from "@/lib/arc-network";

/** Server-side Arc connection shared by API routes that verify on-chain state. */

const chainId = ARC.chainId;
// ARC_RPC_URL (server-only) can point at a private RPC provider; otherwise the public one.
export const ARC_RPC_URL = process.env.ARC_RPC_URL || ARC.rpcUrl;
export const ESCROW_FACTORY = ARC.escrowFactory;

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
