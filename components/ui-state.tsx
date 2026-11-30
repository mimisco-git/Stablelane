import type { ReactNode } from "react";

type BaseProps = {
  title: string;
  detail: string;
  action?: ReactNode;
};

export function LoadingState({ title, detail, action }: BaseProps) {
  return (
    <div className="surface-inset p-5">
      <div className="mb-4 grid gap-2">
        <div className="h-2.5 w-28 animate-pulse rounded-full bg-white/[0.08]" />
        <div className="h-2.5 w-44 animate-pulse rounded-full bg-white/[0.05]" />
      </div>
      <div className="text-[0.9rem] font-medium text-[#e4ebe4]">{title}</div>
      <p className="mt-1 text-[0.82rem] leading-6 text-[#8d9a92]">{detail}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function EmptyState({ title, detail, action }: BaseProps) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-white/[0.09] bg-white/[0.012] px-6 py-10 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03]">
        <span className="size-2 rounded-full bg-[#4c5951]" />
      </div>
      <div className="text-[0.94rem] font-medium text-[#e4ebe4]">{title}</div>
      <p className="mt-1.5 max-w-sm text-[0.83rem] leading-6 text-[#8d9a92]">{detail}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function InlineNotice({
  title,
  detail,
  tone = "neutral",
}: {
  title: string;
  detail: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const styles =
    tone === "success"
      ? "border-[rgba(208,251,103,.16)] bg-[rgba(208,251,103,.05)] [&_strong]:text-[var(--accent)]"
      : tone === "warning"
        ? "border-[rgba(216,196,139,.18)] bg-[rgba(216,196,139,.05)] [&_strong]:text-[var(--accent-3)]"
        : "border-white/[0.07] bg-white/[0.02] [&_strong]:text-[#e4ebe4]";

  return (
    <div className={`rounded-[14px] border px-4 py-3 ${styles}`}>
      <strong className="block text-[0.86rem] font-semibold">{title}</strong>
      <div className="mt-0.5 text-[0.82rem] leading-6 text-[#9aab9f]">{detail}</div>
    </div>
  );
}
