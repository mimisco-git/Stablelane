import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { CLIENT, INVOICE_ID } from "./mocks/fixtures.mjs";

/**
 * Accessibility before every release:
 * 1. axe (WCAG 2.2 AA rules) on every page people reach without an account, in each state.
 * 2. What a screen reader announces on the money pages: headings to jump between, named
 *    controls, and a sensible order. These are the things automated rules can't judge.
 */

test.beforeAll(async ({ request }) => {
  await request.get("http://127.0.0.1:54321/__test/reset");
  await request.get("http://127.0.0.1:8545/__test/reset");
});

async function audit(page: Page) {
  // Let entrance animations settle so colours are measured at their final opacity.
  await page.waitForTimeout(1200);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`)).toEqual([]);
}

const pages: [string, string][] = [
  ["home", "/"],
  ["sign in", "/auth"],
  ["create account", "/auth?mode=signup"],
  ["sign-in error", "/auth?error=Invalid+login+credentials"],
  ["password reset", "/auth/reset"],
  ["payment page", `/pay/${INVOICE_ID}`],
  ["invoice status", `/invoice/${INVOICE_ID}`],
  ["client portal (not found)", "/client/00000000-0000-4000-8000-000000000000"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
];
for (const [name, path] of pages) {
  test(`no WCAG 2.2 AA violations: ${name}`, async ({ page }) => {
    await page.goto(path);
    await audit(page);
  });
}

test("no WCAG 2.2 AA violations: payment page in French", async ({ page, context }) => {
  await context.addCookies([{ name: "sl_locale", value: "fr", url: "http://127.0.0.1:3100" }]);
  await page.goto(`/pay/${INVOICE_ID}`);
  await expect(page.locator('[lang="fr"]').first()).toBeAttached();
  await audit(page);
});

test("screen reader: the payment page can be navigated by headings", async ({ page }) => {
  await page.goto(`/pay/${INVOICE_ID}`);
  const headings = page.getByRole("heading");
  await expect(headings.first()).toBeVisible();
  const names = (await headings.allInnerTexts()).map((h) => h.trim().toLowerCase());
  expect(names).toEqual(expect.arrayContaining(["brand identity system", "scope", "milestones", "pay this invoice"]));
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("table", { name: "Amounts due" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Payment steps" })).toBeVisible();
});

test("screen reader: sign-in fields come in the order people fill them", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "keyboard order is a desktop concern");
  await page.goto("/auth");
  await page.getByLabel("Email", { exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Forgot password?" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeFocused();
  // The Sign in / Create account switch controls the form it sits above.
  await expect(page.getByRole("tabpanel", { name: "Sign in" })).toBeVisible();
});

test("screen reader: errors are announced, and the bad field is marked", async ({ page }) => {
  await page.goto("/auth");
  await page.getByLabel("Email", { exact: true }).fill("nope");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Enter a valid email address.");
  await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("aria-invalid", "true");
});

test("screen reader: the invoice timeline says which step is current, once", async ({ page }) => {
  await page.goto(`/invoice/${INVOICE_ID}`);
  const current = page.locator('li[aria-current="step"]');
  await expect(current).toHaveCount(1);
  await expect(current).toContainText("Awaiting payment");
  const snapshot = await current.ariaSnapshot();
  expect(snapshot).not.toMatch(/Now/); // the visual "Now" badge isn't read out
  expect(snapshot).toMatch(/current step/);
});

test("screen reader: home page demos are described, not read out number by number", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: /Example: a 12,400 USDC invoice/ })).toBeAttached();
  const body = await page.locator("body").ariaSnapshot();
  expect(body).not.toContain("0x7a3f");
  expect(body).not.toContain("78,070.55");
  // Product cards are links; their names are the card's title and description, not the demo inside.
  const treasury = page.locator('#products a[href="/app/treasury-pro"]');
  const name = await treasury.evaluate((el) => (el as HTMLElement).innerText);
  expect(name).toContain("Treasury");
  expect(await treasury.ariaSnapshot()).not.toContain("78,070.55"); // …but not announced
});

test("screen reader: approving a milestone keeps focus where the action is", async ({ page, request }) => {
  // Fresh escrow: pay, then have the freelancer request milestone 1.
  await request.get("http://127.0.0.1:54321/__test/reset");
  await request.get("http://127.0.0.1:8545/__test/reset");
  await page.addInitScript(({ account, rpc }) => {
    let id = 0;
    (window as unknown as { ethereum: unknown }).ethereum = {
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        if (method === "eth_requestAccounts" || method === "eth_accounts") return [account];
        if (method === "eth_chainId") return "0x4cef52";
        if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
        const res = await fetch(rpc, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params: params ?? [] }) });
        const json = await res.json();
        if (json.error) throw new Error(json.error.message);
        return json.result;
      },
    };
  }, { account: CLIENT, rpc: "http://127.0.0.1:8545" });
  await page.goto(`/pay/${INVOICE_ID}`);
  await page.getByRole("button", { name: "Connect wallet" }).click();
  await page.getByRole("button", { name: /Pay 3,000\.00 USDC/ }).first().click();
  await expect(page.getByRole("heading", { name: "Payment locked in escrow" })).toBeVisible({ timeout: 30_000 });
  await request.get(`http://127.0.0.1:8545/__test/request?invoice=${INVOICE_ID}&index=0`);

  await page.goto(`/invoice/${INVOICE_ID}`);
  await page.getByRole("button", { name: "Connect wallet to approve" }).click();
  await expect(page.getByRole("button", { name: "Approve and release" })).toBeFocused();
  await page.getByRole("button", { name: "Approve and release" }).click();
  await expect(page.getByRole("group", { name: /Confirm release of/ })).toBeFocused();
  await page.getByRole("button", { name: "Not yet" }).click();
  await expect(page.getByRole("button", { name: "Approve and release" })).toBeFocused();

  await page.getByRole("button", { name: "Something's wrong?" }).click();
  await expect(page.getByLabel("What needs to change?")).toBeFocused();
});
