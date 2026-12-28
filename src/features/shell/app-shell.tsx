"use client";

import { ChartColumn, CircleUserRound, Code, House, MessageSquare, Network, Timer, TriangleAlert, User, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/primitives";
import { computeXp, levelInfo } from "@/domain/xp";
import { cn } from "@/lib/cn";
import { applyTheme } from "@/lib/theme";
import { useStore } from "@/store/app-store";
import { TimerChip } from "@/features/focus/focus-view";
import { startSync, useSyncStatus } from "@/sync/engine";
import type { AppState } from "@/domain/types";

type NavItem = { href: string; label: string; short?: string; icon: LucideIcon };

const NAV: NavItem[] = [
  { href: "/today", label: "Today", icon: House },
  { href: "/map", label: "Skill map", short: "Path", icon: Network },
  { href: "/practice", label: "Practice", icon: Code },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/progress", label: "Progress", icon: ChartColumn },
  { href: "/profile", label: "Profile", icon: User },
];

/** Profile moves to the top bar on mobile, so the bottom bar keeps five items. */
const MOBILE_NAV = NAV.filter((item) => item.href !== "/profile");

/** Screens that use the wide workspace layout (main column plus a right rail). */
const WIDE_ROUTES = ["/today", "/map"];

function isActive(pathname: string, href: string) {
  if (href === "/practice") return pathname.startsWith("/practice") || pathname.startsWith("/challenge");
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const snap = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const state = snap.status === "ready" ? snap.state : null;
  const sync = useSyncStatus();
  // A signed-in user on a new device may have an account that hasn't been pulled yet.
  const waitingForAccount = !sync.authChecked || (sync.phase === "syncing" && !!sync.email);
  const needsOnboarding = state !== null && !state.profile.onboardingCompleted && !waitingForAccount;

  useEffect(() => {
    startSync();
  }, []);

  useEffect(() => {
    if (needsOnboarding) router.replace("/start");
  }, [needsOnboarding, router]);

  useEffect(() => {
    if (state) applyTheme(state.profile.theme);
  }, [state?.profile.theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const focusMode = pathname.startsWith("/challenge");
  const wide = WIDE_ROUTES.some((r) => pathname.startsWith(r));

  return (
    <div className={cn("min-h-dvh", !focusMode && "md:grid md:grid-cols-[15rem_1fr]")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar (hidden in focus mode: lessons and challenges get the whole screen) */}
      {!focusMode && (
        <aside className="sticky top-0 hidden h-dvh flex-col gap-7 border-r border-line bg-surface px-3 py-5 md:flex">
          <Link href="/today" className="px-2.5" aria-label="BitByBit home">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex flex-col gap-0.5">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-[var(--radius-sm)] px-2.5 py-2 text-[0.9375rem] transition-colors",
                    active ? "bg-surface-2 font-semibold text-ink" : "font-medium text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  <item.icon size={18} strokeWidth={2} aria-hidden="true" className={active ? "text-accent" : undefined} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {state && <SidebarHabits state={state} />}
          <div className="mt-auto flex flex-col gap-3">
            <Link href="/profile#feedback" className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-muted hover:bg-bg hover:text-ink">
              <MessageSquare size={16} aria-hidden="true" /> Send beta feedback
            </Link>
            {state && <LevelCard state={state} />}
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-col">
        {/* Mobile top bar */}
        {!focusMode && (
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
            <Link href="/today" aria-label="BitByBit home">
              <Wordmark size={20} />
            </Link>
            <span className="flex items-center gap-2">
              {state && <LevelChip state={state} />}
              <Link href="/profile#feedback" aria-label="Send beta feedback" className="grid size-11 place-items-center rounded-[var(--radius-sm)] text-muted">
                <MessageSquare size={20} strokeWidth={2} aria-hidden="true" />
              </Link>
              <Link
                href="/profile"
                aria-label="Profile"
                aria-current={pathname.startsWith("/profile") ? "page" : undefined}
                className={cn("grid size-11 place-items-center rounded-[var(--radius-sm)]", pathname.startsWith("/profile") ? "text-accent" : "text-muted")}
              >
                <CircleUserRound size={22} strokeWidth={2} aria-hidden="true" />
              </Link>
            </span>
          </header>
        )}

        <main id="main" className={cn("mx-auto w-full flex-1 px-4 pt-5 sm:px-6 md:pt-8", wide || focusMode ? "max-w-6xl md:px-8" : "max-w-4xl", focusMode ? "pt-[max(1.25rem,env(safe-area-inset-top))] pb-0 sm:pb-10" : "pb-28 md:pb-12")}>
          {snap.status === "ready" && snap.issue && <LoadIssueBanner issue={snap.issue} />}
          {snap.status === "ready" && snap.saveFailed && (
            <Banner>Your browser blocked saving. Progress from this session may not be kept after you close the tab.</Banner>
          )}
          {sync.claim && !pathname.startsWith("/profile") && !focusMode && (
            <Banner>
              You&apos;re almost signed in. Your progress isn&apos;t syncing yet.{" "}
              <Link href="/profile" className="font-semibold underline underline-offset-4">
                Finish signing in
              </Link>
            </Banner>
          )}
          {state?.timer && !pathname.startsWith("/focus") && !focusMode && (
            <Link
              href="/focus"
              className="mb-5 flex items-center justify-between gap-3 rounded-[var(--radius-md)] bg-panel px-4 py-2.5 text-sm font-semibold text-panel-text"
            >
              <span>Focus session in progress</span>
              <TimerChip timer={state.timer} />
            </Link>
          )}
          {state && state.profile.onboardingCompleted ? children : <ShellSkeleton />}
        </main>

        {/* Mobile bottom nav */}
        {!focusMode && (
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
            {MOBILE_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[0.75rem] font-medium", active ? "font-semibold text-ink" : "text-muted")}
                >
                  <item.icon size={21} strokeWidth={2} aria-hidden="true" className={active ? "text-accent" : undefined} />
                  {item.short ?? item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}

function SidebarHabits({ state }: { state: AppState }) {
  const habits = state.habits.filter((h) => !h.archived);
  if (habits.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 px-2.5">
      <h2 id="sidebar-habits" className="text-[0.8125rem] font-medium text-faint">
        Habits
      </h2>
      <ul className="flex flex-col gap-1">
        {habits.map((h) => (
          <li key={h.id}>
            <Link href={`/habit?id=${encodeURIComponent(h.id)}`} className="-mx-1.5 flex items-center gap-2.5 rounded-[var(--radius-sm)] px-1.5 py-1 text-[0.875rem] text-muted hover:bg-bg hover:text-ink">
              <span className="size-2.5 rounded-[2px]" style={{ backgroundColor: `var(--hc-${h.color}-fg)` }} aria-hidden="true" />
              <span className="truncate">{h.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LevelCard({ state }: { state: AppState }) {
  const xp = computeXp(state).total;
  const { level, current, next } = levelInfo(xp);
  return (
    <div className="flex flex-col gap-2 border-t border-line px-2.5 pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[0.875rem] font-medium text-muted">
          Level <span className="font-pixel text-lg text-ink">{level}</span>
        </span>
        <span className="font-mono text-[0.8125rem] font-medium text-xp">{xp} XP</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-[2px] bg-surface-3" role="progressbar" aria-label={`Level ${level} progress`} aria-valuemin={0} aria-valuemax={next} aria-valuenow={current}>
        <div className="h-full bg-xp-fill" style={{ width: `${Math.round((current / next) * 100)}%` }} />
      </div>
      <p className="text-[0.8125rem] text-faint">
        {next - current} XP to level {level + 1}
      </p>
    </div>
  );
}

function LevelChip({ state }: { state: AppState }) {
  const xp = computeXp(state).total;
  const { level } = levelInfo(xp);
  return (
    <span className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-line bg-surface px-2.5 py-1 text-[0.8125rem] font-medium">
      <span className="text-muted">
        Lv <span className="font-pixel text-base text-ink">{level}</span>
      </span>
      <span className="font-mono text-xp">{xp} XP</span>
    </span>
  );
}

function Banner({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mb-5 flex items-start gap-3 rounded-[var(--radius-md)] border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-ink">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

function LoadIssueBanner({ issue }: { issue: "corrupt" | "newer-version" }) {
  return (
    <Banner>
      {issue === "corrupt"
        ? "We couldn't read your saved progress, so we started fresh. A backup copy was kept in this browser's storage. Contact support if you need it recovered."
        : "Your saved progress was created by a newer version of BitByBit. Refresh the page to load the latest version. Your original data has been kept."}
    </Banner>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}
