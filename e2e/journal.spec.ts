import { expect, test, type Page } from "@playwright/test";

async function onboardWithReading(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Reading/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge/);
}

test("a reading journal: add, see it on the habit page, edit and delete", async ({ page }) => {
  await onboardWithReading(page);
  await page.goto("/today");

  // Quick log, then add a note to it.
  await page.getByRole("button", { name: /Min: mark Reading/ }).click();
  await page.getByRole("button", { name: "Add a note?" }).click();
  const note = page.getByRole("dialog", { name: /Add a note · Reading/ });
  await expect(note.getByRole("radio", { name: "Just a note" })).toHaveAttribute("aria-checked", "true");
  await note.getByLabel("Book").fill("Atomic Habits");
  await note.getByLabel("Takeaways").fill("Make it obvious");
  await note.getByRole("button", { name: "Save entry" }).click();

  // The habit page shows the entry and the day's credit.
  await page.getByRole("link", { name: "Reading" }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/habit\/?\?id=/);
  await expect(page.getByRole("heading", { level: 1, name: /Reading/ })).toBeVisible();
  await expect(page.getByText("Make it obvious")).toBeVisible();
  await expect(page.getByText("Currently reading")).toBeVisible();

  // Edit it, then delete it; the quick log keeps the day.
  await page.getByRole("button", { name: /Edit entry: Atomic Habits/ }).click();
  const edit = page.getByRole("dialog", { name: /Edit entry · Reading/ });
  await edit.getByLabel("Pages").fill("12");
  await edit.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText(/Atomic Habits · 12 pages/)).toBeVisible();

  await page.getByRole("button", { name: /Edit entry: Atomic Habits/ }).click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page.getByText("Make it obvious")).toHaveCount(0);
  await expect(page.getByText("Logged from Today")).toBeVisible();

  // Range switch works.
  await page.getByRole("radio", { name: "Year" }).click();
  await expect(page.getByRole("radio", { name: "Year" })).toHaveAttribute("aria-checked", "true");
});

test("an unknown habit link shows a friendly page", async ({ page }) => {
  await onboardWithReading(page);
  await page.goto("/habit?id=does-not-exist");
  await expect(page.getByRole("heading", { name: "This habit isn't here" })).toBeVisible();
});
