import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CodeBlock } from "./code-block";

function setWidths(el: HTMLElement, { client, scroll }: { client: number; scroll: number }) {
  Object.defineProperty(el, "clientWidth", { configurable: true, value: client });
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: scroll });
}

describe("CodeBlock", () => {
  afterEach(cleanup);

  it("shows no fade when the code fits", () => {
    render(<CodeBlock code="SELECT 1;" language="sql" />);
    expect(screen.getByTestId("code-fade-right").className).toContain("opacity-0");
    expect(screen.getByTestId("code-fade-left").className).toContain("opacity-0");
  });

  it("fades the edge that hides code and follows the scroll position", () => {
    render(<CodeBlock code={"SELECT name FROM employees WHERE name LIKE '_e%';"} language="sql" />);
    const pre = screen.getByLabelText(/Code snippet/);
    setWidths(pre, { client: 200, scroll: 400 });

    fireEvent.scroll(pre, { target: { scrollLeft: 0 } });
    expect(screen.getByTestId("code-fade-right").className).toContain("opacity-100");
    expect(screen.getByTestId("code-fade-left").className).toContain("opacity-0");
    expect(pre.getAttribute("aria-label")).toMatch(/scroll sideways/);

    fireEvent.scroll(pre, { target: { scrollLeft: 200 } });
    expect(screen.getByTestId("code-fade-right").className).toContain("opacity-0");
    expect(screen.getByTestId("code-fade-left").className).toContain("opacity-100");
  });
});
