import { ARC, type ArcNetworkKey, ARC_LABEL } from "@/lib/arc-network";

export type EnvironmentName = ArcNetworkKey;

export type NetworkConfig = {
  key: EnvironmentName;
  label: string;
  mode: "active" | "preview";
  rpcUrl: string;
  chainId: number;
  explorerUrl: string;
  gasToken: string;
  hasCompleteConfig: boolean;
};

/** The network this deployment runs on (see lib/arc-network.ts). */
export const activeNetwork: NetworkConfig = {
  key: ARC.key,
  label: ARC.isTestnet ? `${ARC_LABEL}` : "Arc mainnet",
  mode: "active",
  rpcUrl: ARC.rpcUrl,
  chainId: ARC.chainId,
  explorerUrl: ARC.explorerUrl,
  gasToken: "USDC",
  hasCompleteConfig: Boolean(ARC.escrowFactory),
};

/**
 * Kept for older callers. The network is a deployment setting, not a per-visitor choice,
 * so every environment name resolves to the active network.
 */
export function getNetworkConfig(_environment?: EnvironmentName): NetworkConfig {
  return activeNetwork;
}

export const networks: Record<EnvironmentName, NetworkConfig> = {
  testnet: activeNetwork,
  mainnet: activeNetwork,
};
