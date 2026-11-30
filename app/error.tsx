"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown when a page crashes while rendering. Keeps visitors inside the product with a way forward.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <div className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[var(--accent)]">Something went wrong</div>
        <h1 className="mb-4 font-[family-name:var(--font-cormorant)] text-[2.5rem] leading-[1.05] tracking-[-0.05em]">
          This page hit a snag.
        </h1>
        <p className="mb-8 text-[0.95rem] leading-7 text-[var(--muted)]">
          Try again. If it keeps happening, come back in a few minutes.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[var(--accent)] px-5 py-3 text-[0.92rem] font-bold text-[#08100b] transition hover:-translate-y-px"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-full border border-white/8 bg-white/3 px-5 py-3 text-[0.92rem] font-bold text-[var(--text)] transition hover:bg-white/5"
          >
            Back to home
          </Link>
        </div>
        {error.digest ? <p className="mt-6 text-[0.75rem] text-[#6f7d74]">Reference: {error.digest}</p> : null}
      </div>
    </main>
  );
}
