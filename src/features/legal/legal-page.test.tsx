import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { LEGAL } from "@/lib/legal";

const text = (page: React.ReactElement) => render(page).container.textContent ?? "";

describe("legal pages", () => {
  afterEach(() => {
    cleanup();
    Object.assign(LEGAL, { operator: null, contactEmail: null, governingLaw: null });
  });

  it.each([
    ["privacy", PrivacyPage],
    ["terms", TermsPage],
  ])("%s never shows an unfilled placeholder, and always says how to reach us", (_name, Page) => {
    const t = text(<Page />);
    expect(t).not.toMatch(/\[[^\]]*\]|TODO|null|undefined/);
    expect(t).toMatch(/send feedback from your Profile/);
  });

  it("uses the owner's details once they're filled in", () => {
    Object.assign(LEGAL, { operator: "Example Person", contactEmail: "hello@example.com", governingLaw: "Exampleland" });
    const terms = text(<TermsPage />);
    expect(terms).toContain("operated by Example Person");
    expect(terms).toContain("governed by the laws of Exampleland");
    expect(text(<PrivacyPage />)).toContain("or email hello@example.com");
  });
});
