"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { questionsFor } from "@/content/bank";
import { LANGUAGE_LIST, LANGUAGES, type LanguageId } from "@/content/languages";
import { TOPICS_BY_LANGUAGE } from "@/content/topics";
import { learningPath } from "@/domain/path";
import { FREE_LANGUAGE_SWITCH_DAYS, nextLanguageSwitch, setLanguage } from "@/domain/state";
import type { AppState } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatDate, type LocalDate } from "@/lib/dates";
import { dispatch } from "@/store/app-store";

/** Course picker: one learning path per language. Progress in every language is kept. */
export function LanguageSwitcher({ state, today, pro }: { state: AppState; today: LocalDate; pro: boolean }) {
  const [confirming, setConfirming] = useState<LanguageId | null>(null);
  const current = state.profile.language;
  const lockedUntil = nextLanguageSwitch(state, today, pro);

  function choose(id: LanguageId) {
    if (id === current) return setConfirming(null);
    if (pro) return dispatch((s, ctx) => setLanguage(s, id, ctx, true));
    setConfirming(id);
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Language" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {LANGUAGE_LIST.map((l) => {
          const path = learningPath(TOPICS_BY_LANGUAGE[l.id], questionsFor(l.id), state.attempts);
          const on = l.id === current;
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(l.id)}
              className={cn(
                "flex shrink-0 flex-col items-start rounded-[var(--radius-md)] border-2 px-3.5 py-2 text-left transition-colors",
                on ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong",
              )}
            >
              <span className="font-display text-sm font-semibold text-ink">{l.name}</span>
              <span className="text-[0.7rem] text-faint">
                {path.masteredSkills}/{path.totalSkills} skills
              </span>
            </button>
          );
        })}
      </div>

      {confirming && (
        <div className="animate-rise-in mt-3 rounded-[var(--radius-md)] border border-line bg-surface p-4 text-sm" role="status">
          {lockedUntil ? (
            <>
              <p className="text-ink">
                On the free plan you can change language once every {FREE_LANGUAGE_SWITCH_DAYS} days. Your next switch is available on{" "}
                <span className="font-semibold">{formatDate(lockedUntil, { weekday: "long", month: "short", day: "numeric" })}</span>.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href="/pricing" className="inline-flex items-center rounded-[var(--radius-md)] bg-accent-fill px-3 py-1.5 font-semibold text-accent-ink">
                  Learn every language with Pro
                </a>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                  Not now
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-ink">
                Switch to <span className="font-semibold">{LANGUAGES[confirming].name}</span>? Your daily challenge and path will use it from now on. Your{" "}
                {LANGUAGES[current].name} progress is kept. On the free plan you can switch again in {FREE_LANGUAGE_SWITCH_DAYS} days.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    dispatch((s, ctx) => setLanguage(s, confirming, ctx, false));
                    setConfirming(null);
                  }}
                >
                  Switch to {LANGUAGES[confirming].name}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                  Cancel
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
