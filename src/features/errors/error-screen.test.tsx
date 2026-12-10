import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorScreen } from "./error-screen";
import { RELOAD_KEY } from "./recovery";

vi.mock("../telemetry/telemetry", () => ({ reportError: vi.fn() }));

const reload = vi.fn();
Object.defineProperty(window, "location", { value: { ...window.location, reload }, writable: true });

afterEach(() => {
  cleanup();
  reload.mockClear();
  sessionStorage.clear();
});

describe("ErrorScreen", () => {
  it("offers to try again for an ordinary crash and reports it", async () => {
    const { reportError } = await import("../telemetry/telemetry");
    const retry = vi.fn();
    render(<ErrorScreen error={new Error("boom")} retry={retry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message: "boom" }));
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads once by itself when the app was updated underneath an open tab", () => {
    const stale = Object.assign(new Error("Loading chunk 9 failed."), { name: "ChunkLoadError" });
    render(<ErrorScreen error={stale} retry={() => {}} />);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RELOAD_KEY)).not.toBeNull();
  });

  it("doesn't reload again straight after an automatic reload", () => {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    const stale = Object.assign(new Error("Loading chunk 9 failed."), { name: "ChunkLoadError" });
    render(<ErrorScreen error={stale} retry={() => {}} />);
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "BitByBit was updated" })).toBeTruthy();
  });
});
