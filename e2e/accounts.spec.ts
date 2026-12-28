import { expect, test, type Page } from "@playwright/test";

/**
 * Accounts, against a fake Supabase, so nothing real is ever contacted. Needs a build made with
 * NEXT_PUBLIC_SUPABASE_URL=https://supabase.e2e.test; `npm run test:e2e:accounts` does both steps.
 */
const CLOUD = "https://supabase.e2e.test";
const LINK_OWNER = { id: "00000000-0000-0000-0000-00000000000e", email: "someone.else@example.com", aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };

test.skip(!process.env.E2E_ACCOUNTS, "needs the accounts build (npm run test:e2e:accounts)");
// Routes below don't see requests a service worker makes.
test.use({ serviceWorkers: "block" });

function sessionLink(path = "/") {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const jwt = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: LINK_OWNER.id, email: LINK_OWNER.email, exp, aud: "authenticated", role: "authenticated" })}.c2ln`;
  return `${path}#access_token=${jwt}&expires_in=3600&refresh_token=r1&token_type=bearer&type=invite`;
}

/** Records every call that would change something in the cloud. */
async function fakeCloud(page: Page) {
  const calls: { name: string; body: unknown }[] = [];
  let revision = 0;
  await page.route(`${CLOUD}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (path === "/auth/v1/user") return route.fulfill({ json: LINK_OWNER, headers });
    if (path === "/auth/v1/logout") return route.fulfill({ status: 204, headers });
    if (path.startsWith("/rest/v1/rpc/")) {
      const name = path.split("/").pop()!;
      if (name === "record_metric" || name === "report_client_error") return route.fulfill({ status: 204, headers });
      calls.push({ name, body: request.postDataJSON() });
      return route.fulfill({ json: name === "save_state" ? ++revision : null, headers });
    }
    return route.fulfill({ json: [], headers });
  });
  return calls;
}

async function becomeGuest(page: Page) {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my first challenge" }).click();
  await expect(page).toHaveURL(/\/challenge/);
}

const savedState = (page: Page) => page.evaluate(() => localStorage.getItem("bitbybit:state"));

test("someone else's sign-in link can't take a guest's progress", async ({ page }) => {
  const calls = await fakeCloud(page);
  await becomeGuest(page);
  const before = await savedState(page);

  await page.goto("about:blank");
  await page.goto(sessionLink());
  await expect(page.getByRole("heading", { name: "Is this your account?" })).toBeVisible();
  await expect(page.getByText(LINK_OWNER.email)).toBeVisible();
  expect(page.url()).not.toContain("access_token");

  // Even after clicking through that, nothing is uploaded without a second, specific yes.
  await page.getByRole("button", { name: "Yes, sign in" }).click();
  await expect(page.getByText("Add this device's progress to your account?")).toBeVisible();
  await page.goto("/today");
  await expect(page.getByText("Your progress isn't syncing yet.")).toBeVisible();
  await page.waitForTimeout(2500); // longer than the upload delay
  expect(calls).toEqual([]);

  await page.getByRole("link", { name: "Finish signing in" }).click();
  await page.getByRole("button", { name: "Not my account" }).click();
  await expect(page.getByRole("button", { name: "Email me a link" })).toBeVisible();
  expect(calls).toEqual([]);
  expect(await savedState(page)).toBe(before);
});

test("saying yes adds the guest's progress and syncs", async ({ page }) => {
  const calls = await fakeCloud(page);
  await becomeGuest(page);
  await page.goto("about:blank");
  await page.goto(sessionLink());
  await page.getByRole("button", { name: "Yes, sign in" }).click();
  await page.getByRole("button", { name: "Add my progress" }).click();
  await expect(page.getByText("Synced", { exact: true })).toBeVisible();
  expect(calls.map((c) => c.name)).toContain("save_state");
});

test("guests can send feedback", async ({ page }) => {
  const calls = await fakeCloud(page);
  await becomeGuest(page);
  await page.goto("/profile");
  await page.getByLabel("Type").selectOption("bug");
  await page.getByLabel("Message").fill("The timer is confusing");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Thanks! Your feedback was sent.")).toBeVisible();
  expect(calls).toEqual([{ name: "submit_guest_feedback", body: { p_kind: "bug", p_message: "The timer is confusing", p_question_id: null } }]);
});
