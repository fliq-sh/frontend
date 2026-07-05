import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { EXEC_TARGET_URL } from "./config";

// Read the seeded job URLs currently shown in the desktop jobs table. Each seeded
// job has a distinct URL rendered in a `<span title="https://example.com/e2e/…">`,
// which lets us tell pages apart.
async function visibleJobUrls(page: Page): Promise<string[]> {
  const cells = page.locator('table span[title^="https://example.com/e2e/"]');
  await expect(cells.first()).toBeVisible();
  return cells.allTextContents();
}

test.describe("jobs", () => {
  test("create a job via the dialog and see it in the list", async ({ page }) => {
    const url = `https://example.com/e2e/created/${Date.now()}`;
    await page.goto("/app/jobs");

    await page.getByRole("button", { name: "Schedule job" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Schedule a job" })).toBeVisible();
    await dialog.getByPlaceholder("https://example.com/webhook").fill(url);
    // Method/time defaults are fine — the default fires ~1 min out, so the row
    // lands as `pending`, which is exactly what we assert appears in the list.
    await dialog.getByRole("button", { name: "Schedule job" }).click();
    await expect(dialog).toBeHidden();

    await expect(page.locator("table").getByText(url)).toBeVisible();
  });

  test("a job runs end-to-end and reaches completed", async ({ page, api }) => {
    // Immediate job against a public 200 endpoint → the scheduler executes it.
    await api.createJob({ url: EXEC_TARGET_URL, method: "GET", scheduled_at: new Date().toISOString() });
    await page.goto("/app/jobs");

    // The list auto-polls every 10s; reload to observe the transition promptly.
    await expect(async () => {
      await page.reload();
      await expect(
        page.locator("table").getByText("completed", { exact: true }).first(),
      ).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 40_000 });
  });

  test("filter tabs narrow the list by status", async ({ page, api }) => {
    await api.seedJobs(3, { tag: "filter" }); // far-future → stay pending
    await page.goto("/app/jobs");
    await expect(page.locator("table").getByText("https://example.com/e2e/filter/0000")).toBeVisible();

    await page.getByRole("tab", { name: "Pending" }).click();
    await expect(page.getByRole("tab", { name: "Pending" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("table").getByText("https://example.com/e2e/filter/0000")).toBeVisible();

    await page.getByRole("tab", { name: "Completed" }).click();
    await expect(page.getByRole("tab", { name: "Completed" })).toHaveAttribute("aria-selected", "true");
    // The empty state renders in both the desktop table and the mobile card list;
    // scope to the table so we assert the one visible at this viewport.
    await expect(page.locator("table").getByText("No jobs match")).toBeVisible();
  });

  // Pagination wiring: the dashboard drives the keyset cursor correctly — a full
  // first page, forward navigation, no row shown on two pages (a forward-cursor
  // duplicate regression), and Prev restores page 1 from the back-stack.
  test("pagination advances and returns without duplicating rows", async ({ page, api }) => {
    const PER_PAGE = 25;
    const TOTAL = 30; // → page 1 full (25), page 2 the remainder
    await api.seedJobs(TOTAL, { tag: "page" });

    await page.goto("/app/jobs");
    await expect(page.getByText(`${PER_PAGE} jobs on this page`)).toBeVisible();
    const page1 = await visibleJobUrls(page);
    expect(page1).toHaveLength(PER_PAGE);

    // `exact` so we don't also match the Next.js dev-tools button ("…Next.js…").
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Page 2")).toBeVisible();
    const page2 = await visibleJobUrls(page);
    expect(page2.length).toBeGreaterThan(0);
    expect(page1.filter((u) => page2.includes(u)), "a job appeared on two pages").toEqual([]);

    await page.getByRole("button", { name: "Prev", exact: true }).click();
    await expect(page.getByText(`${PER_PAGE} jobs on this page`)).toBeVisible();
    expect(await visibleJobUrls(page)).toEqual(page1);
  });

  // Strict keyset invariant: every seeded row must appear on exactly one page.
  // BLOCKED on a live core-api bug — the keyset cursor drops one boundary row per
  // page (off-by-one). The fix lives on fliq-sh/core-api branch
  // `fix/keyset-pagination-off-by-one` (PR #63) and is NOT yet merged to main, so
  // this fails against any current build. Reproduced independently with curl: seed
  // 30 jobs, then GET /jobs?limit=25 + ?cursor= returns 25 + 4 = 29 (one url
  // missing). Remove `.fixme` once #63 merges — the test should then pass as-is.
  test.fixme("pagination keeps every row exactly once across pages (keyset no-drop)", async ({ page, api }) => {
    const PER_PAGE = 25;
    const TOTAL = 30;
    const seeded = await api.seedJobs(TOTAL, { tag: "nodrop" });

    await page.goto("/app/jobs");
    await expect(page.getByText(`${PER_PAGE} jobs on this page`)).toBeVisible();
    const page1 = await visibleJobUrls(page);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Page 2")).toBeVisible();
    const page2 = await visibleJobUrls(page);

    const seen = new Set([...page1, ...page2]);
    const missing = seeded.filter((u) => !seen.has(u));
    expect(missing, "a job was dropped between pages (keyset off-by-one)").toEqual([]);
  });
});
