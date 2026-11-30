import {
  BadgeCheck,
  BookOpen,
  ChartLine,
  FileText,
  Globe,
  Landmark,
  LayoutDashboard,
  LayoutTemplate,
  PiggyBank,
  Repeat,
  Settings,
  ShieldCheck,
  Sparkles,
  Split,
  UserRound,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const appNav: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/app", label: "Overview", icon: LayoutDashboard },
      { href: "/app/invoices", label: "Invoices", icon: FileText },
      { href: "/app/escrows", label: "Escrows", icon: ShieldCheck },
      { href: "/app/clients", label: "Clients", icon: Users },
      { href: "/app/payouts", label: "Payouts", icon: Split },
      { href: "/app/agent", label: "Agent", icon: Sparkles },
    ],
  },
  {
    label: "Tools",
    items: [
      { href: "/app/treasury-pro", label: "Treasury", icon: Landmark },
      { href: "/app/escrow-mini", label: "Escrow Mini", icon: Zap },
      { href: "/app/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/app/recurring", label: "Recurring", icon: Repeat },
      { href: "/app/savings", label: "Savings Pot", icon: PiggyBank },
    ],
  },
  {
    label: "Revenue",
    items: [
      { href: "/app/ledger", label: "Ledger", icon: BookOpen },
      { href: "/app/analytics", label: "Analytics", icon: ChartLine },
      { href: "/app/passport", label: "Passport", icon: BadgeCheck },
      { href: "/app/arc", label: "Arc", icon: Globe },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/app/settings", label: "Settings", icon: Settings },
      { href: "/app/account", label: "Account", icon: UserRound },
    ],
  },
];

/** Pages reached from inside other pages, so the breadcrumb still has a name for them. */
const extraLabels: Record<string, string> = {
  "/app/treasury": "Treasury",
  "/app/notifications": "Notifications",
  "/app/preferences": "Preferences",
  "/app/activity": "Activity",
  "/app/audit": "Audit trail",
  "/app/approvals": "Approvals",
  "/app/my-approvals": "My approvals",
  "/app/inbox": "Inbox",
  "/app/identity": "Identity",
  "/app/invitations": "Invitations",
  "/app/access": "Access",
  "/app/ops": "Operations",
  "/app/launch": "Launch",
  "/app/readiness": "Readiness",
  "/app/transactions": "Transactions",
  "/app/start": "Get started",
};

export function isActive(href: string, pathname: string) {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Returns the section name and, for nested routes, a sub-page name. */
export function crumbsFor(pathname: string): string[] {
  if (pathname === "/app") return ["Overview"];
  const all = appNav.flatMap((g) => g.items);
  const match =
    all.filter((i) => i.href !== "/app" && isActive(i.href, pathname)).sort((a, b) => b.href.length - a.href.length)[0];
  const base = match?.label ?? extraLabels[pathname] ??
    Object.entries(extraLabels).find(([href]) => pathname.startsWith(`${href}/`))?.[1] ?? "Workspace";
  const rest = pathname.slice((match?.href ?? "").length).split("/").filter(Boolean);
  if (!match || rest.length === 0) return [base];
  if (rest[0] === "new") return [base, "New"];
  if (rest[rest.length - 1] === "edit") return [base, "Edit"];
  return [base, "Detail"];
}
