import { randomUUID } from "node:crypto";
import { test as base, expect } from "@playwright/test";
import { mintToken } from "./utils/token";
import { BackendApi } from "./utils/api";
import { API_URL } from "./config";

type Fixtures = {
  /** Unique backend user id (JWT `sub`) for this test — isolates its data. */
  authSub: string;
  /** A valid HS256 token for `authSub`, minted fresh per test. */
  authToken: string;
  /** core-api client bound to `authToken`, for seeding/inspecting backend state. */
  api: BackendApi;
};

export const test = base.extend<Fixtures>({
  // A brand-new user per test invocation — auto-provisioned by the API on first
  // call with a fresh 100k credit balance and empty lists. A random id (not a
  // stable per-test one) means data never accumulates across re-runs, keeping
  // every test independent even under `fullyParallel`.
  authSub: async ({}, use) => {
    await use(`e2e_${randomUUID().replace(/-/g, "")}`);
  },

  authToken: async ({ authSub }, use) => {
    await use(mintToken(authSub));
  },

  api: async ({ playwright, authToken }, use) => {
    const ctx = await playwright.request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${authToken}` },
    });
    await use(new BackendApi(ctx));
    await ctx.dispose();
  },

  // Inject the `e2e_token` cookie so the dashboard authenticates as `authSub`
  // (the frontend reads it in E2E mode — see src/lib/api.ts / src/proxy.ts).
  // Tests needing the signed-out or expired states clear/override it themselves.
  context: async ({ context, authToken, baseURL }, use) => {
    await context.addCookies([
      { name: "e2e_token", value: authToken, url: baseURL ?? "http://localhost:3100" },
    ]);
    await use(context);
  },
});

export { expect };
