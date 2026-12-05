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

test("focus timer survives a refresh and logs a session", async ({ page }) => {
  await page.clock.install();
  await onboard(page);
  await page.goto("/focus");
  await page.getByRole("button", { name: "Start focus session" }).click();
  await expect(page.getByText("Focusing")).toBeVisible();

  await page.clock.fastForward("12:00");
  await page.reload();
  await expect(page.getByRole("timer")).toHaveAccessibleName(/Elapsed 12:0\d/);

  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.fastForward("30:00"); // paused time doesn't count
  await expect(page.getByRole("timer")).toHaveAccessibleName(/Elapsed 12:0\d/);

  await page.getByRole("button", { name: "Finish" }).click();
  const dialog = page.getByRole("dialog", { name: /Log 12 minutes/ });
  await dialog.getByRole("button", { name: "Log session" }).click();
  await expect(page.getByRole("button", { name: "Start focus session" })).toBeVisible();

  await page.goto("/today");
  await expect(page.getByText(/Minimum completed by your coding session/)).toBeVisible();
});

test("progress shows achievements with honest, unearned defaults", async ({ page }) => {
  await onboard(page);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Achievements" })).toBeVisible();
  await expect(page.getByText("First Bit (not yet earned)")).toBeAttached();
});

test("profile explains sync when accounts aren't configured, and legal pages load", async ({ page }) => {
  await onboard(page);
  await page.goto("/profile");
  await expect(page.getByText("Sync across devices is coming soon")).toBeVisible();
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy policy" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of use" })).toBeVisible();
});

test("skill map shows standings and starts practice for a topic", async ({ page }) => {
  await onboard(page);
  await page.goto("/map");
  await expect(page.getByRole("heading", { name: "Skill map" })).toBeVisible();
  const wide = (page.viewportSize()?.width ?? 0) >= 1024;
  if (wide) {
    // Desktop: graph node opens the detail panel.
    await page.getByRole("button", { name: /^Strings, Not started/ }).click();
    const panel = page.getByRole("complementary", { name: "Selected topic" });
    await expect(panel.getByRole("heading", { name: "Strings" })).toBeVisible();
    await panel.getByRole("button", { name: "Practice Strings" }).click();
  } else {
    // Mobile: the path row expands in place.
    const row = page.getByRole("button", { name: /^Strings\s*Not started/ });
    await row.click();
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: "Practice Strings" }).click();
  }
  await expect(page).toHaveURL(/\/challenge\?attempt=/);
});
