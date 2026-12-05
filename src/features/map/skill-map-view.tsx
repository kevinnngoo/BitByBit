"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { questionsFor } from "@/content/bank";
import { LANGUAGES } from "@/content/languages";
import { PREREQUISITES } from "@/content/topic-graph";
import { TOPICS_BY_LANGUAGE } from "@/content/topics";
import { Button } from "@/components/ui/button";
import { topicPerformance, type TopicStanding } from "@/domain/challenge";
import { buildSkillMap, type SkillMap, type SkillNode } from "@/domain/skill-map";
import type { AppState } from "@/domain/types";
import { cn } from "@/lib/cn";
import type { LocalDate } from "@/lib/dates";
import { useStore, useToday } from "@/store/app-store";
import { LanguageSwitcher } from "@/features/practice/language-switcher";
import { usePracticeStarter } from "@/features/practice/use-practice";

const STANDING_LABEL: Record<TopicStanding, string> = {
  new: "Not started",
  learning: "Learning",
  building: "Building",
  strong: "Strong",
};

function countByTopic(questions: readonly { topic: string }[]) {
  const m = new Map<string, number>();
  for (const q of questions) m.set(q.topic, (m.get(q.topic) ?? 0) + 1);
  return m;
}

export function SkillMapView() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  if (!state || !clock) return null;
  // Keyed by language so a switch resets the selection.
  return <SkillMapScreen key={state.profile.language} state={state} today={clock.today} />;
}

function SkillMapScreen({ state, today }: { state: AppState; today: LocalDate }) {
  const language = state.profile.language;
  const { start, plan } = usePracticeStarter(state, today);
  const practice = (topic: string) => start({ kind: "lesson", topic });
  const map = useMemo(() => {
    const bank = questionsFor(language);
    return buildSkillMap(TOPICS_BY_LANGUAGE[language], PREREQUISITES[language], topicPerformance(state.attempts, bank), countByTopic(bank));
  }, [state.attempts, language]);
  const [picked, setPicked] = useState<string | null>(null);
  const selectedId = picked ?? map.suggestedId ?? map.nodes[0].id;
  const suggested = map.nodes.find((n) => n.id === map.suggestedId);
  const strongCount = map.nodes.filter((n) => n.standing === "strong").length;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.01em] sm:text-[1.75rem]">Skill map</h1>
          <p className="mt-1 max-w-prose text-muted">
            The {LANGUAGES[language].name} curriculum as a map. Standings come from your recent answers.
          </p>
        </div>
        <p className="text-sm text-muted">
          <span className="font-pixel text-lg text-ink">{strongCount}</span> of {map.nodes.length} topics strong
        </p>
      </header>

      <LanguageSwitcher state={state} today={today} pro={plan.pro} />

      {suggested && (
        <p className="text-sm text-muted">
          Suggested next: <span className="font-semibold text-ink">{suggested.name}</span>
        </p>
      )}

      <Legend />

      {/* Wide screens: the branching map with a detail panel. */}
      <div className="hidden gap-6 lg:grid xl:grid-cols-[minmax(0,1fr)_17rem]">
        <Graph map={map} selectedId={selectedId} onSelect={setPicked} />
        <aside aria-label="Selected topic" className="self-start rounded-[var(--radius-md)] border border-line bg-surface p-5">
          <TopicDetail map={map} node={map.nodes.find((n) => n.id === selectedId)!} onSelect={setPicked} onPractice={practice} />
        </aside>
      </div>

      {/* Narrow screens: the same topics as a vertical path. */}
      <Path map={map} selectedId={picked} onToggle={(id) => setPicked((p) => (p === id ? null : id))} onPractice={practice} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Standing marker: a square bit that fills as the topic gets stronger.
// ---------------------------------------------------------------------------

function BitMarker({ standing, className, onFill }: { standing: TopicStanding; className?: string; onFill?: boolean }) {
  // On a filled (strong) node the marker takes the node's text color instead.
  const color = onFill ? "currentColor" : standing === "learning" ? "var(--xp-fill)" : "var(--accent-fill)";
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("size-3 shrink-0", className)}>
      <rect
        x="0.75"
        y="0.75"
        width="10.5"
        height="10.5"
        rx="2"
        fill="none"
        stroke={standing === "new" ? "var(--border-strong)" : color}
        strokeWidth="1.5"
        strokeDasharray={standing === "new" ? "2 1.5" : undefined}
      />
      {standing === "learning" && <rect x="2.5" y="6" width="3.5" height="3.5" rx="0.5" fill={color} />}
      {standing === "building" && <rect x="2.5" y="2.5" width="3.5" height="7" rx="0.5" fill={color} />}
      {standing === "strong" && <rect x="2.5" y="2.5" width="7" height="7" rx="0.5" fill={color} />}
    </svg>
  );
}

function Legend() {
  const order: TopicStanding[] = ["new", "learning", "building", "strong"];
  return (
    <ul aria-label="Standing key" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
      {order.map((s) => (
        <li key={s} className="flex items-center gap-2">
          <BitMarker standing={s} />
          {STANDING_LABEL[s]}
        </li>
      ))}
    </ul>
  );
}

function nodeLabel(n: SkillNode) {
  const evidence = n.answered === 0 ? "no answers yet" : `${n.correct} of ${n.answered} answers correct`;
  return `${n.name}, ${STANDING_LABEL[n.standing]}, ${evidence}`;
}

const NODE_STYLE: Record<TopicStanding, string> = {
  new: "border-dashed border-line-strong bg-surface text-muted",
  learning: "border-xp-fill bg-surface text-ink",
  building: "border-accent bg-surface text-ink",
  strong: "border-accent-fill bg-accent-fill text-accent-ink",
};

// ---------------------------------------------------------------------------
// Desktop graph
// ---------------------------------------------------------------------------

const HEADER_H = 36;
const ROW_H = 60;
const NODE_H = 48;
const GUTTER = 48;

function Graph({ map, selectedId, onSelect }: { map: SkillMap; selectedId: string; onSelect: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cols = map.groups.length;
  const colW = width / cols;
  const nodeW = Math.max(colW - GUTTER, 0);
  const rows = Math.max(...map.nodes.map((n) => n.row)) + 1;
  const height = HEADER_H + rows * ROW_H;
  const pos = new Map(map.nodes.map((n) => [n.id, { x: n.column * colW, y: HEADER_H + n.row * ROW_H }]));

  function edgePath(from: string, to: string) {
    const a = pos.get(from)!;
    const b = pos.get(to)!;
    const ay = a.y + NODE_H / 2;
    const by = b.y + NODE_H / 2;
    const ax = a.x + nodeW;
    if (a.x === b.x) {
      const bulge = ax + GUTTER * 0.55;
      return `M ${ax} ${ay} C ${bulge} ${ay}, ${bulge} ${by}, ${ax} ${by}`;
    }
    const mid = (ax + b.x) / 2;
    return `M ${ax} ${ay} C ${mid} ${ay}, ${mid} ${by}, ${b.x} ${by}`;
  }

  const lit = (e: { from: string; to: string }) => e.from === selectedId || e.to === selectedId;

  return (
    <div ref={ref} className="relative min-w-0" style={{ height }}>
      {width > 0 && (
        <>
          {map.groups.map((g, i) => (
            <h2 key={g} className="absolute top-0 text-sm font-semibold text-muted" style={{ left: i * colW }}>
              {g}
            </h2>
          ))}
          <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
            {[...map.edges].sort((a, b) => Number(lit(a)) - Number(lit(b))).map((e) => (
              <path
                key={`${e.from}-${e.to}`}
                d={edgePath(e.from, e.to)}
                fill="none"
                stroke={lit(e) ? "var(--signal)" : "var(--border)"}
                strokeWidth={lit(e) ? 2 : 1.5}
              />
            ))}
          </svg>
          {map.nodes.map((n) => {
            const p = pos.get(n.id)!;
            const selected = n.id === selectedId;
            return (
              <button
                key={n.id}
                type="button"
                aria-label={nodeLabel(n)}
                aria-pressed={selected}
                onClick={() => onSelect(n.id)}
                className={cn(
                  "absolute flex items-center gap-2 rounded-[var(--radius-sm)] border-2 px-2.5 text-left text-[0.8125rem] leading-tight font-medium transition-[box-shadow] duration-[var(--dur-fast)]",
                  NODE_STYLE[n.standing],
                  selected && "ring-2 ring-signal ring-offset-2 ring-offset-bg",
                )}
                style={{ left: p.x, top: p.y, width: nodeW, height: NODE_H }}
              >
                <BitMarker standing={n.standing} onFill={n.standing === "strong"} />
                <span className="line-clamp-2">{n.name}</span>
                {n.id === map.suggestedId && (
                  <span className="absolute -top-2 right-2 rounded-[3px] bg-signal px-1.5 text-[0.6875rem] leading-4 font-semibold text-bg">
                    Next
                  </span>
                )}
              </button>
            );
          })}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Detail (shared by the panel and the path)
// ---------------------------------------------------------------------------

function TopicDetail({
  map,
  node,
  onSelect,
  onPractice,
  compact,
}: {
  map: SkillMap;
  node: SkillNode;
  onSelect?: (id: string) => void;
  onPractice: (topic: string) => void;
  compact?: boolean;
}) {
  const byId = new Map(map.nodes.map((n) => [n.id, n]));

  return (
    <div className="flex flex-col gap-4">
      {!compact && (
        <div>
          <p className="text-sm text-muted">{node.group}</p>
          <h2 className="mt-0.5 text-lg font-semibold">{node.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm">
            <BitMarker standing={node.standing} />
            {STANDING_LABEL[node.standing]}
          </p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted">Answers correct</dt>
          <dd className="mt-0.5 font-medium">{node.answered === 0 ? "None yet" : `${node.correct} of ${node.answered}`}</dd>
        </div>
        <div>
          <dt className="text-muted">Questions seen</dt>
          <dd className="mt-0.5 font-medium">
            {node.questionsSeen} of {node.questionCount}
          </dd>
        </div>
      </dl>

      {node.standing !== "strong" && (
        <p className="text-sm text-muted">
          A topic is strong after 6 answers across 3 different questions, with most of your recent ones right.
        </p>
      )}

      {onSelect && (node.prerequisites.length > 0 || node.unlocks.length > 0) && (
        <div className="flex flex-col gap-3 text-sm">
          <Related title="Builds on" ids={node.prerequisites} byId={byId} onSelect={onSelect} />
          <Related title="Leads to" ids={node.unlocks} byId={byId} onSelect={onSelect} />
        </div>
      )}

      <Button
        variant="accent"
        className="self-start"
        disabled={node.questionCount === 0}
        onClick={() => onPractice(node.id)}
      >
        {node.questionCount === 0 ? "No questions yet" : `Practice ${node.name}`}
        {node.questionCount > 0 && <ArrowRight size={16} aria-hidden="true" />}
      </Button>
    </div>
  );
}

function Related({ title, ids, byId, onSelect }: { title: string; ids: string[]; byId: Map<string, SkillNode>; onSelect: (id: string) => void }) {
  if (ids.length === 0) return null;
  return (
    <div>
      <h3 className="text-muted">{title}</h3>
      <ul className="mt-1 flex flex-col">
        {ids.map((id) => {
          const n = byId.get(id)!;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                className="flex min-h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-1 text-left hover:bg-surface-2"
              >
                <BitMarker standing={n.standing} />
                <span className="font-medium">{n.name}</span>
                <span className="sr-only">, {STANDING_LABEL[n.standing]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mobile path
// ---------------------------------------------------------------------------

function Path({
  map,
  selectedId,
  onToggle,
  onPractice,
}: {
  map: SkillMap;
  selectedId: string | null;
  onToggle: (id: string) => void;
  onPractice: (topic: string) => void;
}) {
  return (
    <div className="flex flex-col gap-6 lg:hidden">
      {map.groups.map((g) => (
        <section key={g} aria-labelledby={`path-${g}`}>
          <h2 id={`path-${g}`} className="mb-2 text-[0.9375rem] font-semibold">
            {g}
          </h2>
          <ol className="relative flex flex-col gap-2 before:absolute before:top-3 before:bottom-3 before:left-[1.4375rem] before:w-0.5 before:bg-line">
            {map.nodes
              .filter((n) => n.group === g)
              .map((n) => {
                const open = n.id === selectedId;
                return (
                  <li key={n.id} className="relative">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`path-detail-${n.id}`}
                      onClick={() => onToggle(n.id)}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 rounded-[var(--radius-sm)] border-2 px-3 text-left",
                        NODE_STYLE[n.standing],
                      )}
                    >
                      <BitMarker standing={n.standing} onFill={n.standing === "strong"} />
                      <span className="flex-1 font-medium">{n.name}</span>
                      {n.id === map.suggestedId && (
                        <span className="rounded-[3px] bg-signal px-1.5 text-xs leading-5 font-semibold text-bg">Next</span>
                      )}
                      <span className="text-sm">{STANDING_LABEL[n.standing]}</span>
                    </button>
                    {open && (
                      <div id={`path-detail-${n.id}`} className="mt-2 ml-8 rounded-[var(--radius-md)] border border-line bg-surface p-4">
                        <TopicDetail map={map} node={n} onPractice={onPractice} compact />
                      </div>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
