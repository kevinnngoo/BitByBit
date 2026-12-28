import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { completeOnboarding, createInitialState, setManualCompletion } from "@/domain/state";
import { ctxFor } from "@/domain/test-helpers";
import type { AppState } from "@/domain/types";
import { BitCalendar } from "./bit-calendar";

const TODAY = "2026-12-01";

function onboarded(): AppState {
  const ctx = ctxFor(TODAY);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { careerGoal: "better-job", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [] },
    ctx,
  );
}

function calendar(state: AppState) {
  return <BitCalendar state={state} habits={state.habits} today={TODAY} weekStartsOn={1} weeks={4} interactive={false} />;
}

describe("Bit Calendar fill moment", () => {
  it("doesn't animate history on first render", () => {
    let s = onboarded();
    s = setManualCompletion(s, s.habits[0].id, TODAY, "full", ctxFor(TODAY));
    const { container } = render(calendar(s));
    expect(container.querySelectorAll("[data-fill-moment]")).toHaveLength(0);
  });

  it("fills today's square when its goal completes while on screen, and only that square", () => {
    const s = onboarded();
    const { container, rerender } = render(calendar(s));
    rerender(calendar(setManualCompletion(s, s.habits[0].id, TODAY, "minimum", ctxFor(TODAY))));
    const moments = container.querySelectorAll("[data-fill-moment]");
    expect(moments).toHaveLength(1);
    expect(moments[0].className).toContain("animate-bit-fill");
  });

  it("plays again when minimum is upgraded to full, but not when a completion is undone", () => {
    const s = onboarded();
    const id = s.habits[0].id;
    const min = setManualCompletion(s, id, TODAY, "minimum", ctxFor(TODAY));
    const { container, rerender } = render(calendar(min));
    expect(container.querySelectorAll("[data-fill-moment]")).toHaveLength(0);
    rerender(calendar(setManualCompletion(min, id, TODAY, "full", ctxFor(TODAY))));
    expect(container.querySelectorAll("[data-fill-moment]")).toHaveLength(1);
    rerender(calendar(s));
    expect(container.querySelector("[data-fill-moment]")).toBeNull();
  });
});

describe("Bit Calendar on a narrow screen", () => {
  afterEach(() => vi.restoreAllMocks());

  it("opens on the latest weeks, and stays put when the person scrolls back", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
    const s = onboarded();
    const { container, rerender } = render(calendar(s));
    const scroller = container.querySelector<HTMLElement>(".overflow-x-auto")!;
    expect(scroller.scrollLeft).toBe(900);
    scroller.scrollLeft = 40;
    rerender(calendar(setManualCompletion(s, s.habits[0].id, TODAY, "minimum", ctxFor(TODAY))));
    expect(scroller.scrollLeft).toBe(40);
  });
});
