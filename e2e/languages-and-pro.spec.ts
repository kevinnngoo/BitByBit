import { expect, test } from "@playwright/test";

test("a new user can pick Python, gets a Python daily challenge, and can switch paths", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("radio", { name: /^Python/ }).click();
  await expect(page.getByRole("heading", { name: "Where are you with Python?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge/);
  await expect(page.getByText("Python", { exact: true }).first()).toBeVisible();

  await page.goto("/practice");
  await expect(page.getByText(/^Python, five questions at a time/)).toBeVisible();
  // Billing isn't configured in tests, so Pro features are free (early access): switching is immediate.
  await page.getByRole("radio", { name: /^SQL/ }).click();
  await expect(page.getByText(/^SQL, five questions at a time/)).toBeVisible();
  await page.getByRole("button", { name: /^SELECT & WHERE: not started/ }).click();
  await expect(page.getByText("SELECT & WHERE").first()).toBeVisible();
  await expect(page.locator(".code-block").first()).toContainText("-- employees");
});

test("pricing explains free vs Pro honestly, and payments stay off until configured", async ({ page, request }) => {
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: "The habit is free. Pro adds depth." })).toBeVisible();
  await expect(page.getByText("$39.99")).toBeVisible();
  await page.getByRole("radio", { name: "Monthly" }).click();
  await expect(page.getByText("$4.99")).toBeVisible();
  await expect(page.getByText(/every Pro feature is free/)).toBeVisible();

  const checkout = await request.post("/api/billing/checkout", { data: { interval: "monthly" } });
  if (!process.env.E2E_BASE_URL) {
    // Server build: the route exists but refuses without accounts/payments configured.
    expect([401, 503]).toContain(checkout.status());
    const webhook = await request.post("/api/billing/webhook", { data: "{}" });
    expect(webhook.status()).toBe(503);
  }
});
