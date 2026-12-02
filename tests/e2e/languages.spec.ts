import { expect, test } from "@playwright/test";
import { INVOICE_ID } from "./mocks/fixtures.mjs";

/** Client pages follow the visitor's language, and the choice can be changed and remembered. */

// Start from an unpaid invoice whatever ran before (the money path pays it).
test.beforeAll(async ({ request }) => {
  await request.get("http://127.0.0.1:54321/__test/reset");
  await request.get("http://127.0.0.1:8545/__test/reset");
});

test.describe("in a French browser", () => {
  test.use({ locale: "fr-FR", extraHTTPHeaders: { "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.5" } });

  test("the payment page is in French with French number formatting", async ({ page }) => {
    await page.goto(`/pay/${INVOICE_ID}`);
    await expect(page.getByText("Payer cette facture").first()).toBeVisible();
    await expect(page.getByText("Facture de Nguyễn Studio")).toBeVisible();
    // French groups thousands with a (narrow) no-break space and uses a decimal comma.
    await expect(page.getByText(/3\s000,00/).first()).toBeVisible();
    await expect(page.locator('[lang="fr"]').first()).toBeVisible();
  });
});

test("the language menu switches and remembers the choice", async ({ page }) => {
  await page.goto(`/pay/${INVOICE_ID}`);
  await expect(page.getByText("Pay this invoice").first()).toBeVisible();
  await page.getByRole("combobox", { name: "Language" }).selectOption("es");
  await expect(page.getByText("Pagar esta factura").first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Pagar esta factura").first()).toBeVisible();
});
