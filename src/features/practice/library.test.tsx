import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { availableTopics, questionsFor } from "@/content/bank";
import { LANGUAGE_IDS } from "@/content/languages";
import { Tabs } from "@/components/ui/tabs";
import { questionRows } from "@/domain/library";
import { completeOnboarding, createInitialState, startPractice } from "@/domain/state";
import { ctxFor } from "@/domain/test-helpers";
import type { AppState } from "@/domain/types";
import { QuestionList } from "./library";
import { usePracticeStarter } from "./use-practice";

const TODAY = "2026-12-01";
const push = vi.fn();
const dispatched: AppState[] = [];
let current: AppState;
let pro = false;

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/sync/plan", () => ({ usePlan: () => ({ pro, paid: false, earlyAccess: false, entitlement: null }) }));
vi.mock("@/store/app-store", () => ({
  dispatch: (fn: (s: AppState, ctx: ReturnType<typeof ctxFor>) => AppState) => {
    current = fn(current, ctxFor(TODAY));
    dispatched.push(current);
  },
}));

function onboarded(): AppState {
  const ctx = ctxFor(TODAY);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { careerGoal: "better-job", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [] },
    ctx,
  );
}

function Harness({ state }: { state: AppState }) {
  const { start } = usePracticeStarter(state, TODAY);
  const language = state.profile.language;
  return (
    <Tabs
      tabs={[
        { id: "plans", label: "Study plans", panel: <p>Plans</p> },
        {
          id: "questions",
          label: "Questions",
          panel: (
            <QuestionList
              rows={questionRows(questionsFor(language), state.attempts)}
              topics={availableTopics(language)}
              onPick={(questionIds) => start({ kind: "pick", questionIds })}
            />
          ),
        },
      ]}
    />
  );
}

afterEach(cleanup);

beforeEach(() => {
  push.mockClear();
  dispatched.length = 0;
  pro = false;
});

function openQuestions() {
  fireEvent.click(screen.getByRole("tab", { name: "Questions" }));
}

function pickTopics(names: string[]) {
  fireEvent.click(screen.getByRole("button", { name: "All topics" }));
  for (const n of names) fireEvent.click(screen.getByRole("checkbox", { name: n }));
}

describe.each(LANGUAGE_IDS)("question list in %s", (language) => {
  it("filters to exactly the chosen topics, and practises only from them", () => {
    current = { ...onboarded(), profile: { ...onboarded().profile, language } };
    render(<Harness state={current} />);
    openQuestions();
    const [a, b] = availableTopics(language);
    pickTopics([a.name, b.name]);
    const expected = questionsFor(language).filter((q) => q.topic === a.id || q.topic === b.id).length;
    expect(screen.getByRole("status")).toHaveTextContent(`Showing ${expected} of ${questionsFor(language).length}`);
    fireEvent.click(screen.getByRole("button", { name: /^Practice \d+ from this list/ }));
    const attempt = current.attempts.at(-1)!;
    expect(attempt.questionIds.length).toBe(Math.min(5, expected));
    expect(attempt.questionIds.every((id) => [a.id, b.id].includes(questionsFor(language).find((q) => q.id === id)!.topic))).toBe(true);
    expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/challenge\?attempt=practice%3A/));
  });
});

describe("selections and limits", () => {
  it("keeps the topic selection when switching tabs and back", () => {
    current = onboarded();
    render(<Harness state={current} />);
    openQuestions();
    pickTopics(["Strings", "Loops"]);
    fireEvent.click(screen.getByRole("tab", { name: "Study plans" }));
    openQuestions();
    expect(screen.getByRole("button", { name: "2 topics" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Strings" })).toBeChecked();
  });

  it("sends a free user who has used today's sessions to pricing instead of starting a session", () => {
    let s = onboarded();
    for (let i = 0; i < 3; i++) s = startPractice(s, { kind: "practice", topics: [] }, ctxFor(TODAY)).state;
    current = s;
    render(<Harness state={s} />);
    openQuestions();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: /^Practice 5 from this list/ }));
    });
    expect(push).toHaveBeenCalledWith("/pricing?reason=practice-limit");
    expect(dispatched).toHaveLength(0);
    // The single-question "Try" goes through the same limit.
    fireEvent.click(within(screen.getAllByRole("listitem")[0]).getByRole("button", { name: /^Try: / }));
    expect(dispatched).toHaveLength(0);
  });

  it("lets Pro practise past the free limit", () => {
    pro = true;
    let s = onboarded();
    for (let i = 0; i < 3; i++) s = startPractice(s, { kind: "practice", topics: [] }, ctxFor(TODAY)).state;
    current = s;
    render(<Harness state={s} />);
    openQuestions();
    fireEvent.click(screen.getByRole("button", { name: /^Practice 5 from this list/ }));
    expect(dispatched).toHaveLength(1);
  });
});
