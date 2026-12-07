import { describe, expect, it } from "vitest";
import { buildErrorReport, firstOwnFrame, scrubText } from "./scrub-error";

const ORIGIN = "https://bitbybit.example";

describe("scrubText", () => {
  it("masks personal data and keeps only paths on this site", () => {
    const out = scrubText(
      `Failed for ana@mail.com at ${ORIGIN}/auth/callback?code=abc#access_token=x and https://other.site/x?y=1, token eyJhbGc.eyJzdWIi.sig user 0b5f3a9e-1c2d-4e5f-8a9b-0c1d2e3f4a5b key sk_live_abc123`,
      ORIGIN,
    );
    expect(out).toBe("Failed for [email] at /auth/callback and [url], token [token] user [id] key [key]");
  });

  it("truncates long messages", () => {
    expect(scrubText("x".repeat(1000), ORIGIN)).toHaveLength(300);
  });
});

describe("firstOwnFrame", () => {
  it("skips frames from extensions and other sites", () => {
    const stack = [
      "TypeError: x is undefined",
      "    at f (chrome-extension://abc/content.js:1:2)",
      "    at g (https://cdn.other.com/lib.js:3:4)",
      `    at h (${ORIGIN}/_next/static/chunks/app.js?v=1:10:20)`,
    ].join("\n");
    expect(firstOwnFrame(stack, ORIGIN)).toBe("/_next/static/chunks/app.js:10:20");
  });
});

describe("buildErrorReport", () => {
  it("ignores errors that didn't come from this site", () => {
    expect(buildErrorReport({ message: "boom", filename: "chrome-extension://abc/x.js" }, ORIGIN, "/today")).toBeNull();
  });

  it("groups repeats of the same error with different numbers", () => {
    const a = buildErrorReport({ message: "Index 3 out of range", stack: `at f (${ORIGIN}/a.js:1:1)` }, ORIGIN, "/today");
    const b = buildErrorReport({ message: "Index 7 out of range", stack: `at f (${ORIGIN}/a.js:1:9)` }, ORIGIN, "/practice");
    expect(a?.fingerprint).toBe(b?.fingerprint);
    expect(a?.route).toBe("/today");
  });
});
