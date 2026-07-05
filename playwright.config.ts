import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, API_URL } from "./e2e/config";

// E2E suite for the Fliq dashboard, driven against a locally-composed core-api
// (docker-compose.e2e.yml). See e2e/README.md for how to run it.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // The dashboard tables render their <table> layout at md+ (mobile stacks to
    // cards); pin a desktop viewport so selectors target the table.
    viewport: { width: 1280, height: 900 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } }],
  // Next.js dev server, pointed at the composed backend. NEXT_PUBLIC_E2E=1 turns
  // on the cookie-based auth shim so no real Clerk instance is needed.
  webServer: {
    command: "npm run dev:e2e",
    url: `${BASE_URL}/sign-in`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_PUBLIC_E2E: "1",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_Y2xlcmsuZXhhbXBsZS5jb20k",
      BACKEND_URL: API_URL,
    },
  },
});
