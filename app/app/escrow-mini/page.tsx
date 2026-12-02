import { ARC_LABEL } from "@/lib/arc-network";
import { DashboardShell } from "@/components/dashboard-shell";
import { EscrowMini } from "@/components/escrow-mini";

export default function EscrowMiniPage() {
  return (
    <DashboardShell
      currentPath="/app/escrow-mini"
      title="Escrow Mini"
      description="Send USDC into escrow instantly. No invoice needed. Release funds when ready."
      badge={`${ARC_LABEL}`}
    >
      <EscrowMini />
    </DashboardShell>
  );
}
