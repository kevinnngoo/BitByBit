import { describe, expect, it } from "vitest";
import { dataSizeWarning } from "./size";

describe("data size warning", () => {
  it("says nothing while there's plenty of room", () => {
    expect(dataSizeWarning(400_000)).toBeNull();
  });
  it("warns early enough to export before syncing or saving fails", () => {
    expect(dataSizeWarning(1_300_000)).toMatch(/1\.3 MB.*Export a copy/);
  });
});
