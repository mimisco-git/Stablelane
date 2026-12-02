// Stand-in for the parts of Supabase the money path uses: the public invoice lookup,
// the service-role reads/updates done by API routes, concerns, and the admin user lookup.
import http from "node:http";
import { INVOICE_ID, FREELANCER, OWNER_ID, SUPABASE_PORT } from "./fixtures.mjs";

const initialInvoice = {
  id: INVOICE_ID, owner_id: OWNER_ID, title: "Brand identity system", workspace_name: "Nguyễn Studio",
  client_name: "Łukasz Dąbrowski", client_email: "client@example.com", currency: "USDC", amount: 3000,
  payment_mode: "Milestone escrow", status: "Sent", escrow_status: "draft", escrow_address: null,
  funding_tx_hash: null, release_tx_hash: null, freelancer_wallet: FREELANCER, due_date: "2026-12-30",
  reference: "INV-2048", description: "Identity system for the relaunch.", created_at: "2026-11-30T10:00:00Z",
  milestones: [{ title: "Discovery", amount: "1000" }, { title: "Design system", amount: "2000" }],
};
let invoice = structuredClone(initialInvoice);
let concerns = [];
let authCalls = []; // sign-in, sign-up, magic-link and reset requests, for the auth page tests
export const GOOD_PASSWORD = "correct-horse-9";
const publicFields = ({ owner_id, ...rest }) => rest;

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*", "Access-Control-Expose-Headers": "Content-Range", ...headers });
  res.end(body === undefined ? "" : JSON.stringify(body));
};

http.createServer((req, res) => {
  if (req.method === "OPTIONS") return send(res, 204);
  let raw = ""; req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const body = raw ? JSON.parse(raw) : {};
    const url = new URL(req.url, "http://x");
    const single = (req.headers.accept || "").includes("vnd.pgrst.object");
    const wrap = (row) => (single ? row : row ? [row] : []);

    if (url.pathname === "/rest/v1/rpc/get_public_invoice") return send(res, 200, body.p_invoice_id === INVOICE_ID ? publicFields(invoice) : null);
    if (url.pathname === "/rest/v1/invoice_drafts") {
      const id = (url.searchParams.get("id") || "").replace("eq.", "");
      const row = id === INVOICE_ID ? invoice : null;
      if (req.method === "PATCH") {
        // confirm-funding: update only if not already funded (escrow_status=neq.funded)
        if (!row || row.escrow_status === "funded") return send(res, 200, []);
        Object.assign(row, body);
        return send(res, 200, [{ id: row.id }]);
      }
      return send(res, 200, wrap(row));
    }
    if (url.pathname === "/rest/v1/workspace_profiles") return send(res, 200, single ? null : []);
    if (url.pathname === "/rest/v1/milestone_concerns") {
      if (req.method === "POST") { concerns.push(body); return send(res, 201); }
      return send(res, 200, [], { "Content-Range": `*/${concerns.length}` });
    }
    if (url.pathname.startsWith("/auth/v1/admin/users/")) return send(res, 200, { id: OWNER_ID, email: "owner@example.com" });
    // Auth: password sign-in succeeds only with GOOD_PASSWORD; sign-up needs email confirmation.
    const user = (email) => ({ id: OWNER_ID, aud: "authenticated", role: "authenticated", email, identities: [{ id: "1" }], app_metadata: { provider: "email" }, user_metadata: {}, created_at: "2026-11-01T00:00:00Z" });
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
      authCalls.push({ kind: "password", email: body.email });
      if (body.password !== GOOD_PASSWORD) return send(res, 400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
      return send(res, 200, { access_token: "e2e-token", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "e2e-refresh", user: user(body.email) });
    }
    if (url.pathname === "/auth/v1/signup") { authCalls.push({ kind: "signup", email: body.email }); return send(res, 200, user(body.email)); }
    if (url.pathname === "/auth/v1/otp") { authCalls.push({ kind: "magic", email: body.email }); return send(res, 200, {}); }
    if (url.pathname === "/auth/v1/recover") { authCalls.push({ kind: "reset", email: body.email, redirect: url.searchParams.get("redirect_to") }); return send(res, 200, {}); }
    if (url.pathname.startsWith("/auth/v1/")) return send(res, 200, { user: null, session: null });
    if (url.pathname === "/__test/state") return send(res, 200, { invoice, concerns, authCalls });
    if (url.pathname === "/__test/reset") { invoice = structuredClone(initialInvoice); concerns = []; authCalls = []; return send(res, 200, { ok: true }); }
    return send(res, 200, []);
  });
}).listen(SUPABASE_PORT, "127.0.0.1", () => console.log(`supabase stand-in on ${SUPABASE_PORT}`));
