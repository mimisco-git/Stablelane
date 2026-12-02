import { ARC } from "@/lib/arc-network";
export const siteConfig = {
  name: "Stablelane",
  description:
    "Stablecoin revenue OS for freelancers, agencies, and remote teams.",
  waitlistEmail:
    process.env.NEXT_PUBLIC_WAITLIST_EMAIL || "you@example.com",
  appMode: ARC.key,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  arc: {
    rpcUrl: ARC.rpcUrl,
    chainId: ARC.chainId,
    explorerUrl: ARC.explorerUrl,
    gasToken: process.env.NEXT_PUBLIC_ARC_GAS_TOKEN || "USDC",
  },
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    publishableKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      "",
  },
};

export const navLinks = [
  { href: "#how", label: "How it works" },
  { href: "#products", label: "Platform" },
  { href: "#circle", label: "Circle" },
  { href: "#milestones", label: "Roadmap" },
];

export const dashboardNav = [
  { href: "/app", label: "Overview" },
  { href: "/app/invoices", label: "Invoices" },
  { href: "/app/escrows", label: "Escrows" },
  { href: "/app/payouts", label: "Payouts" },
  { href: "/app/clients", label: "Clients" },
  { href: "/app/ledger", label: "Ledger" },
  { href: "/app/analytics", label: "Analytics" },
  { href: "/app/agent", label: "Agent" },
  { href: "/app/treasury-pro", label: "Treasury" },
  { href: "/app/arc", label: "Arc" },
  { href: "/app/settings", label: "Settings" },
  { href: "/app/account", label: "Account" },
];
