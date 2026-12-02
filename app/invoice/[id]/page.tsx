import { ClientIntl } from "@/components/client/client-intl";
import { InvoiceStatusView } from "@/components/invoice-status-view";
import type { Metadata } from "next";

// Private, link-only page: keep it out of search engines.
export const metadata: Metadata = {
  title: "Invoice status | Stablelane",
  robots: { index: false, follow: false },
};

export default async function InvoiceStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main id="main" tabIndex={-1} className="min-h-dvh">
      <ClientIntl>
        <InvoiceStatusView invoiceId={id} />
      </ClientIntl>
    </main>
  );
}
