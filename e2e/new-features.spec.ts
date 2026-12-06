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

test("library: study plans start a lesson, and the question list filters and starts a session", async ({ page }) => {
  await onboard(page);
  await page.goto("/practice");
  await page.getByRole("tab", { name: "Study plans" }).click();
  await expect(page.getByRole("heading", { name: "Object-oriented" })).toBeVisible();
  await page.getByRole("button", { name: "Start plan: Object-oriented, next Classes & objects" }).click();
  await expect(page).toHaveURL(/attempt=practice%3Alesson%3Aclasses/);

  await page.goto("/practice");
  await page.getByRole("tab", { name: "Questions" }).click();
  // Several topics at once (this replaced the old "Custom mix" picker).
  await page.getByRole("button", { name: "All topics" }).click();
  await page.getByRole("checkbox", { name: "Strings" }).check();
  await page.getByRole("checkbox", { name: "Loops" }).check();
  await expect(page.getByRole("button", { name: "2 topics" })).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/^Showing \d+ of \d+$/)).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("searchbox", { name: "Search questions" }).fill("hashmap");
  await expect(page.getByText(/^Showing \d+ of \d+$/)).toBeVisible();
  await page.getByRole("button", { name: /^Try: / }).first().click();
  await expect(page).toHaveURL(/\/challenge\?attempt=practice%3A/);
  await expect(page.getByText("1/1")).toBeVisible();
});
