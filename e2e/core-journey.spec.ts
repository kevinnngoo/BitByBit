import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Start your first challenge" }).click();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: /Move to a better tech job/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Reading/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge\/?\?daily=1/);
}

async function answerAll(page: Page) {
  for (let i = 0; i < 5; i++) {
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`Question ${i + 1} of 5`);
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByText(/Correct!|Not quite/)).toBeVisible();
    await page.getByRole("button", { name: i < 4 ? "Continue" : "See results" }).click();
  }
}

async function xp(page: Page): Promise<string> {
  const chip = page.getByText(/^\d+ XP$/).filter({ visible: true }).first();
  await expect(chip).toBeVisible();
  return (await chip.textContent()) ?? "";
}

test("new user onboards, completes the daily challenge, and progress persists", async ({ page }) => {
  await onboard(page);
  await answerAll(page);

  await expect(page.getByRole("heading", { name: /of 5 correct/ })).toBeVisible();
  await expect(page.getByText(/\+\d+ XP/)).toBeVisible();
  await page.getByRole("link", { name: "Back to Today" }).click();

  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByText("Minimum completed by your daily challenge")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Go for the full goal/ })).toBeVisible();
  const before = await xp(page);

  // Refreshing keeps everything.
  await page.reload();
  await expect(page.getByText("Minimum completed by your daily challenge")).toBeVisible();
  expect(await xp(page)).toBe(before);

  // Revisiting the daily challenge shows results instead of a second reward.
  await page.goto("/challenge?daily=1");
  await expect(page.getByRole("heading", { name: /of 5 correct/ })).toBeVisible();
  await page.goto("/today");
  expect(await xp(page)).toBe(before);

  // The Bit Calendar reflects the activity.
  await page.goto("/progress");
  await expect(page.getByRole("gridcell", { name: /Coding minimum/ }).first()).toBeVisible();
});

test("logging a session upgrades coding to full, and a habit can be toggled", async ({ page }) => {
  await onboard(page);
  await page.goto("/today");

  await page.getByRole("button", { name: "Mark Reading minimum goal done" }).click();
  await expect(page.getByRole("button", { name: "Mark Reading minimum goal done" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Mark Reading full goal done" }).click();
  await expect(page.getByRole("button", { name: "Mark Reading full goal done" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Log a coding session" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Log a coding session" });
  await dialog.getByRole("button", { name: "60", exact: true }).click();
  await dialog.getByRole("button", { name: "Save session" }).click();
  await expect(page.getByText("Full goal completed by your coding session")).toBeVisible();
  await expect(page.getByText("2 of 2 done today")).toBeVisible();
});

test("challenge can be resumed after a refresh mid-way", async ({ page }) => {
  await onboard(page);
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Question 2 of 5");
});
