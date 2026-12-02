import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests of the money path against local stand-ins for Supabase and the Arc chain
 * (tests/e2e/mocks). Run: npm run test:e2e
 */
const PORT = 3100;
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "e2e-publishable",
  SUPABASE_SERVICE_ROLE_KEY: "e2e-service-role",
  NEXT_PUBLIC_ARC_NETWORK: "testnet",
  NEXT_PUBLIC_ARC_RPC_URL: "http://127.0.0.1:8545",
  NEXT_PUBLIC_TESTNET_ESCROW_FACTORY_ADDRESS: "0xef8a5C0912f9Bf7260b6C99d8fAd8C57Ff89ddf9",
  NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${PORT}`,
  WALLET_SESSION_SECRET: "e2e-only-secret-that-is-at-least-32-characters-long",
  NEXT_TELEMETRY_DISABLED: "1",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    { command: "node tests/e2e/mocks/supabase.mjs", url: "http://127.0.0.1:54321/__test/state", reuseExistingServer: false, stdout: "ignore" },
    { command: "node tests/e2e/mocks/arc.mjs", port: 8545, reuseExistingServer: false, stdout: "ignore" },
    {
      command: `npx next build && npx next start -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      timeout: 360_000,
      reuseExistingServer: !process.env.CI,
      env,
    },
  ],
});
