import { siteConfig } from "@/lib/site";

/**
 * Calls a public, read-only Supabase function with a plain fetch. The client pages (/pay,
 * /invoice, /client) only need one lookup each, so they skip the ~60 KB Supabase library.
 * Uses the same publishable key the library would send; row-level security still applies.
 */
export async function callPublicRpc<T>(fn: "get_public_invoice" | "get_client_portal", args: Record<string, string>): Promise<T | null> {
  const url = siteConfig.supabase.url;
  const key = siteConfig.supabase.publishableKey;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T | null;
  } catch {
    return null;
  }
}
