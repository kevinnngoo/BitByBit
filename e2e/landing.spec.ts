import { expect, test } from "@playwright/test";

test("landing page explains the product and links to onboarding", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("five minutes at a time");
  await expect(page.getByText("Not real user data")).toBeVisible();
  await page.getByRole("link", { name: "Start free" }).click();
  await expect(page).toHaveURL(/\/start/);
});

test("app routes redirect to onboarding for new visitors", async ({ page }) => {
  await page.goto("/today");
  await expect(page).toHaveURL(/\/start/);
});
