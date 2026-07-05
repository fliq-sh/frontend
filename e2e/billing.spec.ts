import { test, expect } from "./fixtures";
import { EXEC_TARGET_URL } from "./config";

test.describe("billing", () => {
  test("shows the account's real balance and plan", async ({ page }) => {
    await page.goto("/app/billing");
    await expect(page.getByText("Current balance")).toBeVisible();
    await expect(page.getByText("Free plan")).toBeVisible();
    // A freshly auto-provisioned user starts at 100,000 credits. Scope to the
    // balance hero so we assert the real balance, not the "100,000 free credits
    // per day" copy elsewhere on the page.
    const hero = page.locator("div").filter({ hasText: "Current balance" }).last();
    await expect(hero.getByText("100,000")).toBeVisible();
  });

  test("a job execution appears in the transaction history", async ({ page, api }) => {
    // Run one immediate job → one billable `job_execution` (−1 credit).
    await api.createJob({ url: EXEC_TARGET_URL, method: "GET", scheduled_at: new Date().toISOString() });

    // Wait (deterministically, via the API) until the credit has been charged.
    await expect(async () => {
      const { balance } = await api.getBalance();
      expect(balance).toBeLessThan(100_000);
    }).toPass({ timeout: 40_000 });

    // Load billing and reload-retry in case the ledger row lands just after the
    // balance write (the page fetches transactions once, on mount).
    await page.goto("/app/billing");
    await expect(async () => {
      await page.reload();
      await expect(page.getByText("Execution", { exact: true })).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
  });
});
