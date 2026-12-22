import { defineConfig, devices } from "@playwright/test";

// DEMO=1 tests the site with the demo account switched on.
const demo = process.env.DEMO === "1";
const env = {
  NEXT_PUBLIC_DEMO_ACCOUNT: String(demo),
  NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54399",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
};

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: demo ? "demo.spec.ts" : "site.spec.ts",
  fullyParallel: true,
  use: {
    baseURL: "http://localhost:3100",
    // Set CHROME_PATH to use an installed Chrome instead of Playwright's own.
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    { command: "node tests/e2e/fake-supabase.mjs", port: 54399 },
    { command: "npx next build && npx next start -p 3100", port: 3100, env, timeout: 120_000 },
  ],
});
