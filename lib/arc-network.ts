/**
 * The Arc network this deployment runs on. One setting for the whole app:
 *
 *   NEXT_PUBLIC_ARC_NETWORK = "testnet" (default) | "mainnet"
 *
 * Everything network-specific (chain, RPC, explorer, token and contract addresses, labels,
 * faucet links) comes from here, so moving to mainnet is a configuration change, not a code
 * change. Mainnet contract addresses have no defaults on purpose: until the escrow factory is
 * deployed and audited on mainnet, payments stay unavailable there instead of pointing at the
 * wrong contract. See docs/MAINNET_LAUNCH.md.
 *
 * Verified 2026-12-01: Arc mainnet RPC https://rpc.mainnet.arc.io answers with chain id 5042,
 * explorer https://explorer.arc.io, USDC at 0x3600…0000 (same as testnet). EURC's mainnet address
 * is not the testnet one and must be supplied.
 */

export type ArcNetworkKey = "testnet" | "mainnet";

type Preset = {
  chainId: number;
  /** Network name for wallets ("Add network"). */
  chainName: string;
  /** Short label for the UI. */
  label: string;
  rpcUrl: string;
  explorerUrl: string;
  usdc: string;
  eurc: string;
  escrowFactory: string;
  escrowRouter: string;
  /** Where to get test funds; null on mainnet. */
  faucetUrl: string | null;
};

const env = (v: string | undefined) => (v && v.trim()) || "";

const presets: Record<ArcNetworkKey, Preset> = {
  testnet: {
    chainId: 5042002,
    chainName: "Arc Testnet",
    label: "Arc testnet",
    rpcUrl: "https://rpc.testnet.arc.io",
    explorerUrl: "https://explorer.testnet.arc.io",
    usdc: env(process.env.NEXT_PUBLIC_ARC_TESTNET_USDC) || "0x3600000000000000000000000000000000000000",
    eurc: env(process.env.NEXT_PUBLIC_ARC_TESTNET_EURC) || "0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a",
    escrowFactory: env(process.env.NEXT_PUBLIC_TESTNET_ESCROW_FACTORY_ADDRESS),
    escrowRouter: env(process.env.NEXT_PUBLIC_TESTNET_ESCROW_ROUTER_ADDRESS),
    faucetUrl: "https://faucet.circle.com",
  },
  mainnet: {
    chainId: 5042,
    chainName: "Arc",
    label: "Arc",
    rpcUrl: "https://rpc.mainnet.arc.io",
    explorerUrl: "https://explorer.arc.io",
    usdc: "0x3600000000000000000000000000000000000000",
    eurc: env(process.env.NEXT_PUBLIC_ARC_MAINNET_EURC),
    escrowFactory: env(process.env.NEXT_PUBLIC_MAINNET_ESCROW_FACTORY_ADDRESS),
    escrowRouter: env(process.env.NEXT_PUBLIC_MAINNET_ESCROW_ROUTER_ADDRESS),
    faucetUrl: null,
  },
};

const key: ArcNetworkKey = process.env.NEXT_PUBLIC_ARC_NETWORK === "mainnet" ? "mainnet" : "testnet";
const preset = presets[key];

// The older generic overrides (NEXT_PUBLIC_ARC_CHAIN_ID / _RPC_URL / _EXPLORER_URL) were written
// for testnet. They only apply on testnet, so a leftover value can never point mainnet at testnet.
const testnetOverride = (v: string | undefined) => (key === "testnet" ? env(v) : "");

export const ARC = {
  key,
  isTestnet: key === "testnet",
  chainId: Number(testnetOverride(process.env.NEXT_PUBLIC_ARC_CHAIN_ID)) || preset.chainId,
  chainName: preset.chainName,
  /** "Arc testnet" on testnet, "Arc" on mainnet. Use in sentences: `on ${ARC.label}`. */
  label: preset.label,
  rpcUrl:
    key === "mainnet"
      ? env(process.env.NEXT_PUBLIC_ARC_MAINNET_RPC_URL) || preset.rpcUrl
      : env(process.env.NEXT_PUBLIC_ARC_RPC_URL) || preset.rpcUrl,
  explorerUrl: testnetOverride(process.env.NEXT_PUBLIC_ARC_EXPLORER_URL) || preset.explorerUrl,
  usdc: preset.usdc,
  eurc: preset.eurc,
  escrowFactory: preset.escrowFactory,
  escrowRouter: preset.escrowRouter,
  faucetUrl: preset.faucetUrl,
} as const;

/** Short form for UI copy, e.g. `Settles on ${ARC_LABEL}`. */
export const ARC_LABEL = ARC.label;

/** True when EURC invoices can be paid on this network. */
export const EURC_SUPPORTED = Boolean(ARC.eurc);

/** True when the escrow contracts exist on this network, so payments can run. */
export const PAYMENTS_AVAILABLE = Boolean(ARC.escrowFactory);
