import type { ReactNode } from "react";

type DashboardShellProps = {
  /** Kept for compatibility. The sidebar now reads the route itself. */
  currentPath?: string;
  title: string;
  description: string;
  children: ReactNode;
  /** Small label above the title. */
  badge?: string;
  /** Buttons shown to the right of the title. */
  actions?: ReactNode;
};

/** Page header plus content. The sidebar, top bar and session notice come from the app layout. */
export function DashboardShell({ title, description, children, badge, actions }: DashboardShellProps) {
  return (
    <div className="page-enter">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-3xl">
          {badge ? (
            <div className="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#7d8a82]">{badge}</div>
          ) : null}
          <h1 className="font-display text-[clamp(2.3rem,4vw,3.1rem)] leading-[0.95] tracking-[-0.04em] text-[#f1f5ef]">
            {title}
          </h1>
          <p className="mt-3 text-[0.95rem] leading-7 text-[#8d9a92]">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className="grid gap-5">{children}</div>
    </div>
  );
}
