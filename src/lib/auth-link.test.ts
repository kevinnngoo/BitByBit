import { describe, expect, it, vi } from "vitest";
import { AUTH_LINK_BOOT_SCRIPT } from "./auth-link";

function run(pathname: string, hash: string) {
  const replace = vi.fn();
  new Function("location", AUTH_LINK_BOOT_SCRIPT)({ pathname, hash, replace });
  return replace.mock.calls[0]?.[0] as string | undefined;
}

describe("auth link boot script", () => {
  it("forwards a dashboard invite from the home page to the callback, keeping the tokens", () => {
    const hash = "#access_token=a.b.c&expires_in=3600&refresh_token=r1&token_type=bearer&type=invite";
    expect(run("/", hash)).toBe(`/auth/callback${hash}`);
  });

  it("forwards auth errors so the callback can explain them", () => {
    expect(run("/today", "#error=access_denied&error_description=Email+link+is+invalid")).toBe(
      "/auth/callback#error=access_denied&error_description=Email+link+is+invalid",
    );
  });

  it("stays put on the callback page, without a hash, or for ordinary anchors", () => {
    expect(run("/auth/callback", "#access_token=a&refresh_token=r")).toBeUndefined();
    expect(run("/", "")).toBeUndefined();
    expect(run("/profile", "#feedback")).toBeUndefined();
    expect(run("/", "#access_token=only")).toBeUndefined();
  });
});
