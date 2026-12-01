"use client";

import { activeNetwork, type EnvironmentName } from "@/lib/networks";

/**
 * The Arc network for this deployment. It used to be a per-browser choice stored in
 * localStorage; a payment network must be the same for everyone, so it now comes from
 * NEXT_PUBLIC_ARC_NETWORK (lib/arc-network.ts).
 */
export function useAppEnvironment() {
  return {
    ready: true,
    environment: activeNetwork.key as EnvironmentName,
    setEnvironment: (_next: EnvironmentName) => {},
    network: activeNetwork,
  };
}
