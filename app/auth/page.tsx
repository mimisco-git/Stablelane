import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Stablelane or create an account to invoice clients in USDC and EURC with milestone escrow.",
};

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <AuthPanel />
    </Suspense>
  );
}
