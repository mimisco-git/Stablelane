import { expect, test, type Page } from "@playwright/test";
import { CLIENT, INVOICE_ID } from "./mocks/fixtures.mjs";

/**
 * The money path, end to end, against local stand-ins for Supabase and the Arc chain:
 * create an invoice → client pays into escrow → server verifies funding on-chain →
 * freelancer requests a milestone → client approves it → client raises a concern on another.
 */

const SUPABASE = "http://127.0.0.1:54321";
const ARC = "http://127.0.0.1:8545";

/** A browser wallet that signs nothing: it forwards transactions to the stand-in chain. */
async function installWallet(page: Page) {
  await page.addInitScript(
    ({ account, rpc }) => {
      let id = 0;
      (window as unknown as { ethereum: unknown }).ethereum = {
        request: async ({ method, params }: { method: string; params?: unknown[] }) => {
          if (method === "eth_requestAccounts" || method === "eth_accounts") return [account];
          if (method === "eth_chainId") return "0x4cef52";
          if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
          const res = await fetch(rpc, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params: params ?? [] }),
          });
          const json = await res.json();
          if (json.error) throw new Error(json.error.message);
          return json.result;
        },
      };
    },
    { account: CLIENT, rpc: ARC },
  );
}

async function previewMode(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("stablelane_access_mode_v1", "preview");
    localStorage.setItem("stablelane_preview_access_v1", "1");
  });
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ request }) => {
  await request.get(`${SUPABASE}/__test/reset`);
  await request.get(`${ARC}/__test/reset`);
});

test("freelancer creates an invoice", async ({ page }) => {
  await previewMode(page);
  await page.goto("/app/invoices/new");
  await page.getByLabel("Invoice title").fill("Website redesign");
  await page.getByLabel("Client name").fill("Atlas Commerce");
  await page.getByLabel("Client email").fill("ap@atlas.example");
  await page.getByLabel("Total amount").fill("2400");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page).toHaveURL(/\/app\/invoices$/);
  await expect(page.getByText("Website redesign").first()).toBeVisible();
});

test("client pays the invoice into escrow and the server records it", async ({ page, request }) => {
  await installWallet(page);
  await page.goto(`/pay/${INVOICE_ID}`);
  await expect(page.getByRole("heading", { name: "Brand identity system" })).toBeVisible();
  await expect(page.getByText("Invoice from Nguyễn Studio")).toBeVisible();

  await page.getByRole("button", { name: "Connect wallet" }).click();
  await expect(page.getByText(/50,000\.00 USDC/)).toBeVisible();

  await page.getByRole("button", { name: /Pay 3,000\.00 USDC/ }).first().click();
  await expect(page.getByRole("heading", { name: "Payment locked in escrow" })).toBeVisible({ timeout: 30_000 });

  // The server verified the escrow on-chain and marked the invoice funded.
  const state = await (await request.get(`${SUPABASE}/__test/state`)).json();
  expect(state.invoice.escrow_status).toBe("funded");
  expect(state.invoice.status).toBe("In escrow");
});

test("client approves a delivered milestone", async ({ page, request }) => {
  await request.get(`${ARC}/__test/request?invoice=${INVOICE_ID}&index=0`);
  await installWallet(page);
  await page.goto(`/invoice/${INVOICE_ID}`);
  await expect(page.getByText("1 milestone is ready for your review.")).toBeVisible();

  await page.getByRole("button", { name: "Connect wallet to approve" }).click();
  await page.getByRole("button", { name: "Approve and release" }).click();
  await page.getByRole("button", { name: "Yes, release 1,000.00 USDC" }).click();
  await expect(page.getByText(/Released 1,000\.00 USDC to Nguyễn Studio/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("1,000.00 of 3,000.00 USDC released")).toBeVisible();
});

test("client raises a concern about another milestone", async ({ page, request }) => {
  await request.get(`${ARC}/__test/request?invoice=${INVOICE_ID}&index=1`);
  await page.goto(`/invoice/${INVOICE_ID}`);
  await page.getByRole("button", { name: "Something's wrong?" }).click();
  await page.getByLabel("What needs to change?").fill("The design system is missing the dark theme tokens.");
  await page.getByLabel(/Your email/).fill("client@example.com");
  await page.getByRole("button", { name: "Send to Nguyễn Studio" }).click();
  await expect(page.getByText("Concern sent to Nguyễn Studio.")).toBeVisible();

  const state = await (await request.get(`${SUPABASE}/__test/state`)).json();
  expect(state.concerns).toHaveLength(1);
  expect(state.concerns[0]).toMatchObject({ milestone_index: 1, reply_email: "client@example.com" });
});

test("payment pages can't be framed by another site", async ({ request }) => {
  const res = await request.get(`/pay/${INVOICE_ID}`);
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
});
