import { test, expect } from "./fixtures";

test.describe("buffers", () => {
  test("create a buffer and enqueue an item", async ({ page }) => {
    const name = `E2E Buffer ${Date.now()}`;
    await page.goto("/app/buffers");

    // Create the buffer via the dialog.
    await page.getByRole("button", { name: "New buffer" }).click();
    const create = page.getByRole("dialog");
    await expect(create.getByRole("heading", { name: "Create buffer" })).toBeVisible();
    await create.getByPlaceholder("Stripe API").fill(name);
    await create.getByPlaceholder("https://api.stripe.com/v1/charges").fill("https://example.com/");
    await create.getByRole("button", { name: "Create buffer" }).click();
    await expect(create).toBeHidden();

    // The buffer row shows up; expand it to reveal the (empty) items panel.
    const row = page.locator("table").getByText(name);
    await expect(row).toBeVisible();
    await row.click();
    // The items panel renders in both the desktop table and the mobile card list;
    // scope to the table so we assert the one visible at this viewport.
    const items = page.locator("table");
    await expect(items.getByText("No items yet — push one to get started.")).toBeVisible();

    // Push an item into the buffer.
    await page.getByRole("button", { name: "Push item" }).click();
    const push = page.getByRole("dialog");
    await expect(push.getByRole("heading", { name: "Push item to buffer" })).toBeVisible();
    await push.getByPlaceholder('{"key": "value"}').fill('{"e2e": true}');
    await push.getByRole("button", { name: "Push item" }).click();
    await expect(push).toBeHidden();

    // The item is now enqueued: the empty state is gone and an item row renders
    // in the buffer's items list (its status drains pending → completed).
    await expect(items.getByText("No items yet — push one to get started.")).toBeHidden();
    await expect(items.locator("ul > li").first()).toBeVisible();
  });
});
