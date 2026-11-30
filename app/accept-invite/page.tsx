import { Suspense } from "react";
import { BrandLockup } from "@/components/brand";
import Link from "next/link";
import { InvitationAcceptanceCenter } from "@/components/invitation-acceptance-center";
import { LoadingState } from "@/components/ui-state";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[640px] px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/" className="mb-10 inline-flex items-center gap-2.5">
<BrandLockup size={48} textClassName="text-[1.3rem]" />
      </Link>
      <h1 className="font-display text-[clamp(2.2rem,5vw,2.9rem)] leading-[1] tracking-[-0.04em] text-[#f1f5ef]">
        Workspace invitation
      </h1>
      <p className="mb-8 mt-3 text-[0.95rem] leading-7 text-[#8d9a92]">
        Accept to join the workspace with your signed-in email, or decline to dismiss it.
      </p>
      {children}
    </main>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <Frame>
          <LoadingState title="Loading invitation" detail="Checking invitations for your email address." />
        </Frame>
      }
    >
      <Frame>
        <InvitationAcceptanceCenter />
      </Frame>
    </Suspense>
  );
}
