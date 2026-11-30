type StatusPillProps = {
  label: string;
  tone?: "done" | "lock" | "live" | "neutral";
};

const tones = {
  done: { wrap: "border-[rgba(208,251,103,.18)] bg-[rgba(208,251,103,.07)] text-[#d6ff8a]", dot: "bg-[var(--accent)]" },
  live: { wrap: "border-[rgba(86,214,139,.2)] bg-[rgba(86,214,139,.08)] text-[#8fe8ad]", dot: "bg-[var(--accent-2)]" },
  lock: { wrap: "border-[rgba(216,196,139,.2)] bg-[rgba(216,196,139,.07)] text-[#e3d3a5]", dot: "bg-[var(--accent-3)]" },
  neutral: { wrap: "border-white/[0.08] bg-white/[0.03] text-[#a3b0a8]", dot: "bg-[#6f7d74]" },
} as const;

export function StatusPill({ label, tone = "neutral" }: StatusPillProps) {
  const t = tones[tone];
  return (
    <span
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.72rem] font-medium leading-none ${t.wrap}`}
    >
      <span className={`size-1.5 rounded-full ${t.dot}`} />
      {label}
    </span>
  );
}
