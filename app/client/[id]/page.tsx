import { ClientPortalView } from "@/components/client-portal-view";
import type { Metadata } from "next";

// Private, link-only page: keep it out of search engines.
export const metadata: Metadata = {
  title: "Your invoices | Stablelane",
  robots: { index: false, follow: false },
};

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main id="main" tabIndex={-1} className="min-h-screen">
      <ClientPortalView clientId={id} />
    </main>
  );
}
