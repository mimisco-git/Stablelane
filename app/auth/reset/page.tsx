import type { Metadata } from "next";
import { ResetPasswordPanel } from "@/components/reset-password-panel";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return <ResetPasswordPanel />;
}
