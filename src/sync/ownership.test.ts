import { describe, expect, it } from "vitest";
import { expiredSetAsides, localDataOnSignIn, setAsideKey, setAsidesFor } from "./ownership";

describe("whose data is on this device at sign-in", () => {
  it("merges guest data (no owner recorded) into the account", () => {
    expect(localDataOnSignIn(null, "user-b")).toBe("merge");
  });

  it("keeps syncing when the same account signs in again", () => {
    expect(localDataOnSignIn("user-a", "user-a")).toBe("merge");
  });

  it("never merges another account's data into this account", () => {
    expect(localDataOnSignIn("user-a", "user-b")).toBe("set-aside");
  });
});

describe("set-aside copies", () => {
  const now = "2026-12-10T12:00:00.000Z";
  const keys = [
    setAsideKey("user-a", "2026-12-01T09:00:00.000Z"),
    setAsideKey("user-a", "2026-12-09T09:00:00.000Z"),
    setAsideKey("user-b", "2026-11-01T09:00:00.000Z"),
    "bitbybit:state",
  ];

  it("finds an account's copies, oldest first", () => {
    expect(setAsidesFor(keys, "user-a")).toEqual([keys[0], keys[1]]);
    expect(setAsidesFor(keys, "user-c")).toEqual([]);
  });

  it("expires copies after 30 days so a shared device doesn't keep them forever", () => {
    expect(expiredSetAsides(keys, now)).toEqual([keys[2]]);
  });
});
