import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** A card with a quiet header row: title, optional one-line note, optional link at the right. */
export function Section({
  title,
  note,
  href,
  linkLabel = "View all",
  className,
  bodyClassName,
  children,
}: {
  title: string;
  note?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("surface flex flex-col", className)}>
      <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
        <div className="min-w-0">
          <h2 className="text-[0.98rem] font-semibold text-[#eef3ee]">{title}</h2>
          {note ? <p className="mt-1 text-[0.82rem] leading-5 text-[#7f8c84]">{note}</p> : null}
        </div>
        {href ? <TextLink href={href}>{linkLabel}</TextLink> : null}
      </div>
      <div className={cn("flex-1 px-5 pb-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="hit-area group inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[0.8rem] font-medium text-[#9aab9f] transition hover:bg-white/[0.04] hover:text-[#eef3ee]"
    >
      {children}
      <ArrowUpRight className="size-3.5 transition group-hover:-translate-y-px group-hover:translate-x-px" />
    </Link>
  );
}

export function PrimaryLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[0.86rem] font-bold text-[#08100b] shadow-[0_8px_30px_-10px_rgba(208,251,103,.5)] transition hover:-translate-y-px [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function SecondaryLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-4 text-[0.86rem] font-semibold text-[#e4ebe4] transition hover:border-white/[0.14] hover:bg-white/[0.06] [&_svg]:size-4 [&_svg]:text-[#8d9a92]",
        className,
      )}
    >
      {children}
    </Link>
  );
}
