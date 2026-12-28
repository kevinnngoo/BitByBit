import { ArrowRight, CalendarDays, Check, Code, Gauge, Layers, ShieldCheck } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { getQuestion, QUESTIONS } from "@/content/bank";
import { seededRandom } from "@/domain/challenge";
import { PLAN } from "@/domain/plan";
import { CodeBlock, CodeText } from "@/features/code/code-block";
import { SIGNUPS_OPEN } from "@/lib/signups";
import { cloudConfigured } from "@/sync/supabase";

const PREVIEW_ID = "java-string-concat-order";

export default function LandingPage() {
  const preview = getQuestion(PREVIEW_ID)!;
  const verified = QUESTIONS.filter((q) => q.checks.length > 0).length;

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Wordmark />
        <nav aria-label="Primary" className="flex items-center gap-2">
          <ButtonLink href="/pricing" variant="ghost" size="sm" className="max-sm:hidden">
            Pricing
          </ButtonLink>
          <ButtonLink href="/today" variant="ghost" size="sm" className="max-sm:hidden">
            Open app
          </ButtonLink>
          {cloudConfigured && (
            <ButtonLink href="/sign-in" variant="ghost" size="sm">
              Sign in
            </ButtonLink>
          )}
          <ButtonLink href="/start" size="sm">
            Start free
          </ButtonLink>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16 [&>*]:min-w-0">
          <div>
            <p className="text-sm font-semibold text-accent">For developers who want to show up</p>
            <h1 className="mt-4 font-display text-[2.25rem] font-bold leading-[1.05] tracking-tight min-[400px]:text-[2.6rem] sm:text-6xl">
              Become a better developer, <span className="text-accent">five minutes at a time.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              BitByBit is a daily learning habit for developers: short coding challenges in Java, Python, JavaScript and SQL with real explanations, flexible goals that survive busy weeks, and
              a calendar that shows every bit of progress.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href="/start" size="lg">
                Start your first challenge <ArrowRight size={18} aria-hidden="true" />
              </ButtonLink>
              <span className="text-sm text-faint">Free · no account needed</span>
            </div>
          </div>

          <ChallengePreview question={preview} />
        </section>

        {/* How it works */}
        <section className="border-y border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="font-display text-3xl font-bold tracking-tight">Small enough for your worst day.</h2>
            <p className="mt-3 max-w-2xl text-muted">
              You already know what you should be studying. The hard part is doing it on the days work, commuting, and fatigue get in the way.
            </p>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              <Step n={1} icon={<Code size={20} />} title="Do the daily challenge">
                Five questions, about four minutes: predict the output, spot the bug, choose the right data structure. Every answer comes with an explanation.
              </Step>
              <Step n={2} icon={<Layers size={20} />} title="Hit your minimum, or your full goal">
                The challenge is your minimum. Log a longer coding session (your project, a course, interview prep) to complete the full goal.
              </Step>
              <Step n={3} icon={<CalendarDays size={20} />} title="Watch the bits add up">
                Every completed activity becomes a bit in your calendar. Streaks follow your schedule, so rest days never break them.
              </Step>
            </ol>
          </div>
        </section>

        {/* Bit Calendar */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2 [&>*]:min-w-0">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Consistency you can see.</h2>
            <p className="mt-3 text-muted">
              The Bit Calendar turns showing up into something visible. Minimum days and full days look different, so a five-minute day still counts. It
              just doesn&apos;t pretend to be a two-hour one.
            </p>
            <ul className="mt-6 flex flex-col gap-3 text-[0.95rem]">
              <Bullet>Schedules that fit your life: every day, specific days, or 3× a week</Bullet>
              <Bullet>Missed a day? Tomorrow&apos;s challenge is a gentle way back. No guilt trips.</Bullet>
              <Bullet>Questions you miss come back later for review</Bullet>
            </ul>
          </div>
          <IllustrativeCalendar />
        </section>

        {/* Philosophy */}
        <section className="border-y border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="font-display text-3xl font-bold tracking-tight">Built on systems, not willpower.</h2>
            <p className="mt-3 max-w-2xl text-muted">Inspired by the habit-building ideas popularized by James Clear&apos;s <em>Atomic Habits</em>.</p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Principle title="Obvious">Open the app and see exactly one next step.</Principle>
              <Principle title="Easy">A minimum goal you can finish on a bad day.</Principle>
              <Principle title="Satisfying">Instant feedback, and a new bit every time you show up.</Principle>
              <Principle title="Never miss twice">Missing a day is normal. Coming back is what matters.</Principle>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-5 md:grid-cols-3">
            <Feature icon={<ShieldCheck size={20} />} title="Verified questions">
              Every question is original. {verified} of {QUESTIONS.length} have code we actually run (on a real JDK, CPython, Node.js or PostgreSQL) to check the answer.
            </Feature>
            <Feature icon={<Gauge size={20} />} title="Complements what you use">
              BitByBit doesn&apos;t replace LeetCode, courses, or tutorials. It helps you keep practicing between them.
            </Feature>
            <Feature icon={<LogoMark size={20} className="text-accent" />} title="Private by default">
              No account needed to start, no ads, and no third-party trackers. Your progress stays in your browser unless you choose to sync it.
            </Feature>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-3xl px-5 py-20">
            <h2 className="font-display text-3xl font-bold tracking-tight">Questions</h2>
            <dl className="mt-8 flex flex-col divide-y divide-line">
              <Faq q="Is it free?">
                Yes. The daily challenge, habits, streaks, calendar and the full learning path in one language are free, and will stay free. BitByBit Pro
                ({PLAN.prices.monthly.label}/month or {PLAN.prices.yearly.label}/year) adds every language, unlimited practice, and detailed insights.{" "}
                <a href="/pricing" className="font-semibold text-accent hover:underline">
                  See pricing
                </a>
              </Faq>
              <Faq q="Which languages are supported?">
                Java (from variables to collections and generics), Python, JavaScript, and SQL, each with its own learning path. More will follow based on demand.
              </Faq>
              <Faq q="I'm a complete beginner. Is this for me?">
                If you&apos;re learning one of these languages, yes. Tell us which topics you&apos;ve covered and the daily challenge sticks to those.
              </Faq>
              <Faq q="Where is my data stored?">
                In your browser by default, with no account needed. {SIGNUPS_OPEN ? "If you create an account," : "Accounts are invite-only during the beta. If you have one,"} your progress can also sync, so you can use BitByBit on any device.
                You can export it or delete it anytime.
              </Faq>
              <Faq q="Does it use AI?">
                Questions are drafted with AI help and kept in a fixed bank, so everyone gets the same checked questions. For {verified} of {QUESTIONS.length}, we run the code to
                confirm the answer. Nothing you do in the app is sent to an AI.
              </Faq>
            </dl>
          </div>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-center px-5 py-24 text-center">
          <LogoMark size={40} />
          <h2 className="mt-6 font-display text-4xl font-bold tracking-tight">Your first bit takes four minutes.</h2>
          <ButtonLink href="/start" size="lg" className="mt-8">
            Start now <ArrowRight size={18} aria-hidden="true" />
          </ButtonLink>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-faint sm:flex-row sm:justify-between">
          <span>BitByBit · Become better, bit by bit.</span>
          <span className="flex gap-4">
            <a href="/pricing" className="hover:text-ink">
              Pricing
            </a>
            <a href="/privacy" className="hover:text-ink">
              Privacy
            </a>
            <a href="/terms" className="hover:text-ink">
              Terms
            </a>
            <span>Early access</span>
          </span>
        </div>
      </footer>
    </div>
  );
}

function ChallengePreview({ question }: { question: NonNullable<ReturnType<typeof getQuestion>> }) {
  return (
    <figure className="relative">
      <div className="rounded-[var(--radius-xl)] border border-line bg-surface p-5 shadow-md sm:p-6">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {[1, 1, 0, 0, 0].map((f, i) => (
            <span key={i} className={`h-2.5 flex-1 rounded-[3px] ${f ? "bg-accent-fill" : i === 2 ? "bg-surface-3 ring-2 ring-accent-fill ring-offset-1 ring-offset-surface" : "bg-surface-3"}`} />
          ))}
        </div>
        <div className="mt-5 flex gap-2 text-xs font-semibold">
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">Strings</span>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-muted">Java</span>
        </div>
        <p className="mt-3 font-display text-lg font-semibold">{question.prompt}</p>
        <CodeBlock code={question.code!} className="mt-3" label="Example code" />
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {question.options.map((o, i) => (
            <li
              key={o.id}
              className={`flex items-center gap-2 rounded-[var(--radius-md)] border-2 px-3 py-2.5 ${o.id === question.correctOptionId ? "border-success bg-success-soft" : "border-line"}`}
            >
              <span className="grid size-5 place-items-center rounded-[4px] border border-line-strong text-[0.65rem] font-bold text-muted">
                {o.id === question.correctOptionId ? <Check size={12} className="text-success" aria-label="correct" /> : i + 1}
              </span>
              <CodeText text={o.text} />
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-[var(--radius-md)] bg-success-soft p-3 text-sm text-ink/90">{question.explanation}</p>
      </div>
      <figcaption className="mt-3 text-center text-xs text-faint">A real question from the daily challenge</figcaption>
    </figure>
  );
}

function IllustrativeCalendar() {
  const rand = seededRandom(7);
  const weeks = 20;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const w = Math.floor(i / 7);
    const r = rand();
    const ramp = 0.25 + (w / weeks) * 0.6; // gets more consistent over time
    if (r > ramp) return 0;
    return 1 + Math.floor(rand() * Math.min(4, 1 + w / 4));
  });
  const bg = ["var(--bit-0)", "var(--bit-1)", "var(--bit-2)", "var(--bit-3)", "var(--bit-4)"];
  return (
    <figure className="rounded-[var(--radius-xl)] border border-line bg-surface p-6 shadow-md">
      <div className="overflow-x-auto">
        <div className="inline-grid grid-flow-col grid-rows-7 gap-[3px]" aria-hidden="true">
          {cells.map((v, i) => (
            <span key={i} className="block size-[14px] rounded-[3px]" style={{ background: bg[Math.min(4, v)] }} />
          ))}
        </div>
      </div>
      <figcaption className="mt-4 text-xs text-faint">Illustration of a Bit Calendar filling in over 20 weeks. Not real user data.</figcaption>
    </figure>
  );
}

function Step({ n, icon, title, children }: { n: number; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="rounded-[var(--radius-lg)] border border-line bg-surface p-6">
      <div className="flex items-center justify-between">
        <span className="grid size-10 place-items-center rounded-[10px] bg-accent-soft text-accent" aria-hidden="true">
          {icon}
        </span>
        <span className="font-pixel text-base text-faint">0{n}</span>
      </div>
      <h3 className="mt-5 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{children}</p>
    </li>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-1.5 block size-2.5 shrink-0 rounded-[2px] bg-accent-fill" aria-hidden="true" />
      {children}
    </li>
  );
}

function Principle({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
      <h3 className="font-display font-semibold text-accent">{title}</h3>
      <p className="mt-2 text-sm text-muted">{children}</p>
    </div>
  );
}

function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="grid size-10 place-items-center rounded-[10px] bg-accent-soft text-accent" aria-hidden="true">
        {icon}
      </span>
      <h3 className="mt-4 font-display font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="py-5">
      <dt className="font-semibold">{q}</dt>
      <dd className="mt-1.5 text-muted">{children}</dd>
    </div>
  );
}
