import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isAppCodeUrl, StaleAssetRecovery } from "./stale-assets";
import { RELOAD_KEY } from "./recovery";

const reload = vi.fn();
Object.defineProperty(window, "location", { value: { ...window.location, origin: "http://localhost:3000", reload }, writable: true });

afterEach(() => {
  cleanup();
  reload.mockClear();
  sessionStorage.clear();
  document.head.innerHTML = "";
});

function failScript(src: string) {
  const s = document.createElement("script");
  s.src = src;
  document.head.appendChild(s);
  s.dispatchEvent(new Event("error"));
}

describe("recovering when app code is missing after a deploy", () => {
  it("recognises the app's own code files only", () => {
    expect(isAppCodeUrl("http://localhost:3000/_next/static/chunks/abc.js", "http://localhost:3000")).toBe(true);
    expect(isAppCodeUrl("http://localhost:3000/_next/static/chunks/abc.css", "http://localhost:3000")).toBe(true);
    expect(isAppCodeUrl("https://js.stripe.com/v3/", "http://localhost:3000")).toBe(false);
    expect(isAppCodeUrl("http://localhost:3000/icons/icon-192.png", "http://localhost:3000")).toBe(false);
    expect(isAppCodeUrl("", "http://localhost:3000")).toBe(false);
  });

  it("reloads once when a code file fails to load", () => {
    render(<StaleAssetRecovery />);
    failScript("http://localhost:3000/_next/static/chunks/gone.js");
    failScript("http://localhost:3000/_next/static/chunks/gone.js");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RELOAD_KEY)).not.toBeNull();
  });

  it("ignores other failures and doesn't reload while offline", () => {
    render(<StaleAssetRecovery />);
    failScript("https://js.stripe.com/v3/");
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    failScript("http://localhost:3000/_next/static/chunks/gone.js");
    vi.restoreAllMocks();
    expect(reload).not.toHaveBeenCalled();
  });

  it("shows a way out instead of a blank screen if code is still missing right after reloading", async () => {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    render(<StaleAssetRecovery />);
    failScript("http://localhost:3000/_next/static/chunks/gone.js");
    expect(reload).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert").textContent).toMatch(/couldn't load/);
  });

  it("ignores failed preload hints, so an open tab never reloads before code is actually needed", () => {
    render(<StaleAssetRecovery />);
    for (const rel of ["preload", "modulepreload", "prefetch"]) {
      const l = document.createElement("link");
      l.rel = rel;
      l.href = "http://localhost:3000/_next/static/chunks/later.js";
      document.head.appendChild(l);
      l.dispatchEvent(new Event("error"));
    }
    expect(reload).not.toHaveBeenCalled();
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "http://localhost:3000/_next/static/chunks/page.css";
    document.head.appendChild(css);
    css.dispatchEvent(new Event("error"));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
