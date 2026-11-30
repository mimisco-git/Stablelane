import { WorkspaceAuthGate } from "@/components/workspace-auth-gate";
import { AppFrame } from "@/components/app/app-frame";
import { ToastProvider } from "@/components/toast";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <WorkspaceAuthGate>
      <AppFrame>{children}</AppFrame>
      <ToastProvider />
    </WorkspaceAuthGate>
  );
}
