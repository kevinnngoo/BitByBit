import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { completeOnboarding, createInitialState, startPractice, submitAnswer } from "@/domain/state";
import { getQuestion } from "@/content/bank";
import { ctxFor } from "@/domain/test-helpers";
import type { AppState } from "@/domain/types";
import { ChallengePage } from "./challenge-runner";

const DAY1 = "2026-12-01";
const DAY2 = "2026-12-02";
let state: AppState;
let attemptId = "";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams({ attempt: attemptId }) }));
vi.mock("@/sync/engine", () => ({ submitFeedback: vi.fn() }));
vi.mock("@/sync/plan", () => ({ usePlan: () => ({ pro: true, paid: false, earlyAccess: true, entitlement: null }) }));
vi.mock("@/store/app-store", () => ({ useStore: () => ({ status: "ready", state }), useToday: () => ({ today: "2026-12-02" }), dispatch: vi.fn() }));

afterEach(cleanup);

const QUESTION = "py-reassign";

function begin(day: string) {
  const r = startPractice(state, { kind: "pick", questionIds: [QUESTION] }, ctxFor(day));
  state = r.state;
  attemptId = r.attemptId!;
}
function answer(right: boolean, day: string) {
  const q = getQuestion(QUESTION)!;
  state = submitAnswer(state, attemptId, QUESTION, right ? q.correctOptionId : q.options.find((o) => o.id !== q.correctOptionId)!.id, ctxFor(day));
}
function newLearner() {
  const ctx = ctxFor(DAY1);
  state = completeOnboarding(createInitialState(ctx.now, "UTC"), { language: "python", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [] }, ctx);
}

describe("review label", () => {
  it("shows when a question from an earlier day comes back, and not the first time", () => {
    newLearner();
    begin(DAY1);
    const first = render(<ChallengePage />);
    expect(screen.queryByText("Review")).toBeNull();
    first.unmount();

    answer(false, DAY1);
    begin(DAY2);
    render(<ChallengePage />);
    expect(screen.getByText("Review")).toBeTruthy();
  });
});
