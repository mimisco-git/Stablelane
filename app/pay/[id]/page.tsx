import { ClientPaymentView } from "@/components/client-payment-view";
import type { Metadata } from "next";

// Private, link-only page: keep it out of search engines.
export const metadata: Metadata = {
  title: "Pay invoice | Stablelane",
  robots: { index: false, follow: false },
};

export default async function PayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main id="main" tabIndex={-1} className="min-h-screen">
      <ClientPaymentView invoiceId={id} />
    </main>
  );
}
