"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Clock, Lock, Users, type LucideIcon } from "lucide-react";
import { fetchDashboardStatsDetailed } from "@/lib/supabase-data";
import { cn } from "@/lib/utils";

type Stats = {
  defaultCurrency: string;
  inEscrow: number;
  released: number;
  pendingReleases: number;
  clientCount: number;
  repeatClientCount: number;
};

const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Metric = {
  label: string;
  icon: LucideIcon;
  value: string | null;
  unit?: string;
  note: string;
  emphasis?: boolean;
};

export function DashboardMetricCards() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchDashboardStatsDetailed().then((data) => {
      if (!mounted) return;
      if (data) {
        setStats({
          defaultCurrency: data.defaultCurrency,
          inEscrow: data.inEscrow,
          released: data.released,
          pendingReleases: data.pendingReleases,
          clientCount: data.clientCount,
          repeatClientCount: data.repeatClientCount,
        });
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const cur = stats?.defaultCurrency || "USDC";
  const metrics: Metric[] = [
    {
      label: "Released this month",
      icon: CircleCheck,
      value: stats ? money(stats.released) : null,
      unit: cur,
      note: "Settled from approved milestones",
      emphasis: Boolean(stats && stats.released > 0),
    },
    {
      label: "Locked in escrow",
      icon: Lock,
      value: stats ? money(stats.inEscrow) : null,
      unit: cur,
      note: "Committed by clients, not yet released",
    },
    {
      label: "Awaiting release",
      icon: Clock,
      value: stats ? String(stats.pendingReleases) : null,
      note: stats?.pendingReleases ? "Funded milestones to review" : "Nothing waiting on you",
      emphasis: Boolean(stats && stats.pendingReleases > 0),
    },
    {
      label: "Clients",
      icon: Users,
      value: stats ? String(stats.clientCount) : null,
      note: stats?.repeatClientCount ? `${stats.repeatClientCount} repeat clients` : "Saved client records",
    },
  ];

  return (
    <div className="surface grid overflow-hidden sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((m, i) => {
        const Icon = m.icon;
        return (
          <div
            key={m.label}
            className={cn(
              "relative px-5 py-5",
              i > 0 && "border-t border-white/[0.06] sm:border-t-0",
              i % 2 === 1 && "sm:border-l sm:border-white/[0.06]",
              i >= 2 && "sm:border-t sm:border-white/[0.06] xl:border-t-0",
              i === 2 && "xl:border-l xl:border-white/[0.06]",
            )}
          >
            {m.emphasis ? (
              <span className="absolute inset-x-5 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(208,251,103,.6),transparent)]" />
            ) : null}
            <div className="flex items-center gap-2 text-[0.76rem] font-medium text-[#8d9a92]">
              <Icon className={cn("size-[15px]", m.emphasis ? "text-[var(--accent)]" : "text-[#7f8c84]")} strokeWidth={1.75} />
              {m.label}
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              {loading ? (
                <span className="h-7 w-28 animate-pulse rounded-md bg-white/[0.06]" />
              ) : (
                <>
                  <span
                    className={cn(
                      "num text-[1.7rem] font-medium leading-none",
                      m.value === null ? "text-[#7f8c84]" : m.emphasis ? "text-[var(--accent)]" : "text-[#f1f5ef]",
                    )}
                  >
                    {m.value ?? "—"}
                  </span>
                  {m.unit && m.value !== null ? <span className="num text-[0.74rem] text-[#7f8c84]">{m.unit}</span> : null}
                </>
              )}
            </div>
            <p className="mt-2 text-[0.78rem] text-[#7f8c84]">{stats || loading ? m.note : "Sign in to see live figures"}</p>
          </div>
        );
      })}
    </div>
  );
}
