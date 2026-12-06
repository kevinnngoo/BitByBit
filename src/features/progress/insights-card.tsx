"use client";

import { Bit } from "@/components/brand/bit";
import { Lock } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/primitives";
import { QUESTIONS } from "@/content/bank";
import { languageName } from "@/content/languages";
import { topicName } from "@/content/topics";
import { insights } from "@/domain/insights";
import type { AppState } from "@/domain/types";
import { usePlan } from "@/sync/plan";

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Pro: accuracy by language and the topics that need the most work. */
export function InsightsCard({ state }: { state: AppState }) {
  const { pro } = usePlan();
  const data = insights(state.attempts, QUESTIONS);

  return (
    <section aria-labelledby="insights-title">
      <SectionTitle id="insights-title">Insights</SectionTitle>
      {!pro ? (
        <Card className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-sm text-muted">
            <Lock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            See your accuracy in each language and the topics that need the most work. Part of BitByBit Pro.
          </p>
          <ButtonLink href="/pricing" size="sm" className="shrink-0">
            See Pro
          </ButtonLink>
        </Card>
      ) : data.languages.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Answer a few questions and your accuracy by language and topic will show up here.</p>
        </Card>
      ) : (
        <Card className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Accuracy by language</h3>
            <ul className="mt-3 flex flex-col gap-3">
              {data.languages.map((l) => (
                <li key={l.language}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium text-ink">{languageName(l.language)}</span>
                    <span className="text-muted">
                      {l.accuracy === null ? "–" : pct(l.accuracy)} <span className="text-faint">of {l.answered}</span>
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3"
                    role="progressbar"
                    aria-label={`${languageName(l.language)} accuracy`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((l.accuracy ?? 0) * 100)}
                  >
                    <div className="h-full rounded-full bg-accent-fill" style={{ width: pct(l.accuracy ?? 0) }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Worth another look</h3>
            {data.weakest.length === 0 ? (
              <div className="mt-3 flex items-start gap-3">
                <Bit size={36} />
                <p className="text-sm text-muted">No weak spots yet. Topics show up here once you&apos;ve answered a few questions in them and missed some.</p>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {data.weakest.map((t) => (
                  <li key={t.topic} className="flex items-baseline justify-between gap-3">
                    <span className="text-ink">
                      {topicName(t.topic)} <span className="text-faint">· {languageName(t.language)}</span>
                    </span>
                    <span className="shrink-0 text-muted">{pct(t.accuracy)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}
    </section>
  );
}
