import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge/);
}

test("the learning path runs a one-topic lesson and records progress on the skill", async ({ page }) => {
  await onboard(page);
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Fundamentals" })).toBeVisible();
  await page.getByRole("button", { name: /^Variables & data types: Not started/ }).click();
  await expect(page).toHaveURL(/attempt=practice%3Alesson%3Avariables/);

  for (let i = 0; ; i++) {
    await expect(page.getByText("Variables & data types").first()).toBeVisible();
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
    const next = page.getByRole("button", { name: /^(Continue|See results)/ });
    const label = await next.textContent();
    await next.click();
    if (label?.startsWith("See results")) break;
    expect(i).toBeLessThan(5);
  }

  await expect(page.getByText("Lesson complete")).toBeVisible();
  await page.getByRole("link", { name: "Back to path" }).click();
  await expect(page.getByRole("button", { name: /^Variables & data types: (Learning|Building|Strong), \d+ of \d+ answers correct/ })).toBeVisible();
});

test("the app is installable: manifest, icons and service worker are served", async ({ page, request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const json = await manifest.json();
  expect(json.display).toBe("standalone");
  for (const icon of json.icons as { src: string }[]) expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get("/sw.js")).ok()).toBe(true);

  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
});

test("the Progress calendar opens with today in view", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge/);
  await page.goto("/progress");
  const today = page.getByRole("gridcell", { selected: true });
  await expect(today).toBeInViewport({ ratio: 0.9 });
});
