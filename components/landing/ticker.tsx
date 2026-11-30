const items: { text: string; strong?: boolean }[] = [
  { text: "Arc Testnet", strong: true },
  { text: "Chain ID 5042002" },
  { text: "USDC gas token", strong: true },
  { text: "Sub-second finality" },
  { text: "Escrow factory live", strong: true },
  { text: "MilestoneEscrowFactory.sol" },
  { text: "AI Agent", strong: true },
  { text: "Claude Haiku 4.5" },
  { text: "CCTP V2", strong: true },
  { text: "Cross-chain settlement" },
  { text: "Revenue Passport", strong: true },
  { text: "On-chain credibility" },
  { text: "USYC", strong: true },
  { text: "Tokenized yield on Arc" },
  { text: "Circle Developer Grant", strong: true },
  { text: "2026 Applicant" },
];

function Row({ hidden }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-14 pr-14">
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-3">
          {item.strong && <span className="h-1 w-1 shrink-0 rounded-full bg-primary opacity-50" />}
          <span
            className={`text-[0.7rem] uppercase tracking-[0.12em] ${
              item.strong ? "font-semibold text-muted-foreground" : "font-normal text-[var(--muted-2)]"
            }`}
          >
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Scrolling status strip. The list renders once; the second copy only exists for the seamless loop. */
export function Ticker() {
  return (
    <div
      className="overflow-hidden border-b border-white/[0.06] py-2 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
      role="region"
      aria-label="Platform status"
    >
      <div className="animate-ticker flex w-max whitespace-nowrap">
        <Row />
        <Row hidden />
      </div>
    </div>
  );
}
