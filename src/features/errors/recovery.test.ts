import { describe, expect, it } from "vitest";
import { isStaleBuildError, shouldReloadForStaleBuild } from "./recovery";

describe("recovering from errors", () => {
  it("recognises code that no longer exists after a deploy", () => {
    const chunk = Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" });
    expect(isStaleBuildError(chunk)).toBe(true);
    expect(isStaleBuildError(new Error("Failed to fetch dynamically imported module: /_next/static/chunks/x.js"))).toBe(true);
    expect(isStaleBuildError(new Error("Importing a module script failed."))).toBe(true);
    expect(isStaleBuildError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(false);
    expect(isStaleBuildError("not an error")).toBe(false);
  });

  it("reloads once for a stale build, never in a loop", () => {
    const now = 1_000_000;
    expect(shouldReloadForStaleBuild(null, now)).toBe(true);
    expect(shouldReloadForStaleBuild(now - 5_000, now)).toBe(false);
    expect(shouldReloadForStaleBuild(now - 120_000, now)).toBe(true);
  });
});
