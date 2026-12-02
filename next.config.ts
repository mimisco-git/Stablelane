import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

/** Origins the browser may call: Supabase (REST + realtime) and the Arc RPC endpoints. */
function connectSources() {
  const out = new Set<string>(["'self'", "https://rpc.testnet.arc.io", "https://rpc.mainnet.arc.io", "https://vercel.live"]);
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabase) {
    try {
      const u = new URL(supabase);
      out.add(u.origin);
      out.add(`${u.protocol === "http:" ? "ws:" : "wss:"}//${u.host}`);
    } catch {}
  }
  for (const v of [process.env.NEXT_PUBLIC_ARC_RPC_URL, process.env.NEXT_PUBLIC_ARC_MAINNET_RPC_URL]) {
    if (!v) continue;
    try {
      out.add(new URL(v).origin);
    } catch {}
  }
  if (isDev) out.add("ws://localhost:*").add("http://localhost:*").add("http://127.0.0.1:*");
  return [...out].join(" ");
}

const csp = [
  "default-src 'self'",
  // Next.js inlines small bootstrap scripts; dev mode also needs eval for fast refresh.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src ${connectSources()}`,
  "frame-src https://vercel.live",
  // Nobody may frame Stablelane: stops a fake site wrapping the pay page (clickjacking).
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
