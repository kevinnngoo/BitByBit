import { describe, expect, it } from "vitest";
import { localDataOnSignIn } from "./ownership";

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
