import { test, expect } from "./fixtures";
import { mintToken } from "./utils/token";

// Auth is the first gate on every dashboard flow: the middleware must keep the
// signed-out user out, let a valid session in, and the API layer must surface a
// rejected (expired) token instead of showing stale/blank data.
test.describe("auth", () => {
  test("signed-out visit to /app redirects to sign-in", async ({ context, page }) => {
    await context.clearCookies(); // drop the injected session cookie
    await page.goto("/app");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("a valid session loads the dashboard with real data", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    // The header balance pill only renders "credits" once /billing/balance has
    // resolved with the session token — proof an authenticated call succeeded.
    await expect(page.locator("header").getByText("credits")).toBeVisible();
  });

  test("an expired token surfaces an error instead of data (401 path)", async ({
    context,
    page,
    authSub,
    baseURL,
  }) => {
    await context.clearCookies();
    await context.addCookies([
      { name: "e2e_token", value: mintToken(authSub, -3600), url: baseURL! },
    ]);
    await page.goto("/app/billing");
    // The shell renders (cookie present) but every API call 401s → the billing
    // page shows its explicit failure state rather than a real balance.
    await expect(page.getByText("Failed to load billing information.")).toBeVisible();
  });

  test("clearing the session forces re-authentication", async ({ page, context }) => {
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await context.clearCookies(); // simulate logout / session end
    await page.goto("/app/jobs");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
