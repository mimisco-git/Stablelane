import { expect, test } from "@playwright/test";

/** Sign-in page: every path a person can take, against the Supabase stand-in. */

const SUPABASE = "http://127.0.0.1:54321";
const GOOD_PASSWORD = "correct-horse-9"; // the stand-in accepts only this password

test.beforeEach(async ({ request }) => {
  await request.get(`${SUPABASE}/__test/reset`);
});

const authCalls = async (request: import("@playwright/test").APIRequestContext) =>
  (await (await request.get(`${SUPABASE}/__test/state`)).json()).authCalls as { kind: string; email: string; redirect?: string }[];

test("a wrong password gets a clear message and keeps you on the page", async ({ page }) => {
  await page.goto("/auth");
  await page.getByLabel("Email", { exact: true }).fill("ana@studio.example");
  await page.getByLabel("Password", { exact: true }).fill("nope-nope");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("That email and password don't match.", { exact: false })).toBeVisible();
  await expect(page).toHaveURL(/\/auth/);
});

test("the right password signs you in and opens the workspace", async ({ page }) => {
  await page.goto("/auth");
  await page.getByLabel("Email", { exact: true }).fill("ana@studio.example");
  await page.getByLabel("Password", { exact: true }).fill(GOOD_PASSWORD);
  await page.getByLabel("Password", { exact: true }).press("Enter"); // Enter submits the form
  await expect(page).toHaveURL(/\/app(\/|$|\?)/);
});

test("the form checks the email before sending anything", async ({ page, request }) => {
  await page.goto("/auth");
  await page.getByLabel("Email", { exact: true }).fill("not-an-email");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("aria-invalid", "true");
  expect(await authCalls(request)).toHaveLength(0);
});

test("creating an account asks you to confirm your email", async ({ page, request }) => {
  await page.goto("/auth");
  await page.getByRole("tab", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("new@studio.example");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByText("Use at least 8 characters for your password.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill("a-long-password-1");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(page.getByText("new@studio.example")).toBeVisible();
  expect(await authCalls(request)).toEqual([expect.objectContaining({ kind: "signup", email: "new@studio.example" })]);
});

test("a sign-in link can be emailed instead of using a password", async ({ page, request }) => {
  await page.goto("/auth");
  await page.getByRole("button", { name: "Email me a sign-in link instead" }).click();
  await expect(page.getByRole("heading", { name: "Sign in by email" })).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toHaveCount(0);
  await page.getByLabel("Email", { exact: true }).fill("ana@studio.example");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  expect((await authCalls(request))[0]).toMatchObject({ kind: "magic", email: "ana@studio.example" });
});

test("forgot password sends a reset link that returns to the reset page", async ({ page, request }) => {
  await page.goto("/auth");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("ana@studio.example");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  const [call] = await authCalls(request);
  expect(call).toMatchObject({ kind: "reset", email: "ana@studio.example" });
  expect(call.redirect).toMatch(/\/auth\/reset$/);

  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("an expired reset link says so and offers a way back", async ({ page }) => {
  await page.goto("/auth/reset");
  await expect(page.getByRole("heading", { name: "This link has expired" })).toBeVisible({ timeout: 10_000 });
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/auth$/);
});

test("an error from Google sign-in is shown in plain words", async ({ page }) => {
  await page.goto("/auth?error=Email+not+confirmed");
  await expect(page.getByText("Confirm your email first.", { exact: false })).toBeVisible();
});
