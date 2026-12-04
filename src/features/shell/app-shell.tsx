"use client";

import { ChartColumn, Code, House, Timer, TriangleAlert, User, type LucideIcon } from "lucide-react";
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

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/today", label: "Today", icon: House },
  { href: "/practice", label: "Practice", icon: Code },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/progress", label: "Progress", icon: ChartColumn },
  { href: "/profile", label: "Profile", icon: User },
];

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

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/60 px-4 py-6 md:flex">
        <Link href="/today" className="mb-8 px-2" aria-label="BitByBit home">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-[0.95rem] font-medium transition-colors",
                  active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <item.icon size={18} strokeWidth={2.2} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">{state && <LevelCard state={state} />}</div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile top bar */}
        {!focusMode && (
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
            <Link href="/today" aria-label="BitByBit home">
              <Wordmark size={20} />
            </Link>
            {state && <LevelChip state={state} />}
          </header>
        )}

        <main id="main" className={cn("mx-auto w-full max-w-4xl flex-1 px-4 pt-5 sm:px-6 md:pt-10", focusMode ? "pt-[max(1.25rem,env(safe-area-inset-top))] pb-0 sm:pb-10" : "pb-28 md:pb-12")}>
          {snap.status === "ready" && snap.issue && <LoadIssueBanner issue={snap.issue} />}
          {snap.status === "ready" && snap.saveFailed && (
            <Banner>Your browser blocked saving. Progress from this session may not be kept after you close the tab.</Banner>
          )}
          {state?.timer && !pathname.startsWith("/focus") && !focusMode && (
            <Link
              href="/focus"
              className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent"
            >
              <span>Focus session in progress</span>
              <TimerChip timer={state.timer} />
            </Link>
          )}
          {state && state.profile.onboardingCompleted ? children : <ShellSkeleton />}
        </main>

        {/* Mobile bottom nav */}
        {!focusMode && (
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[0.72rem] font-semibold", active ? "text-accent" : "text-muted")}
                >
                  <item.icon size={20} strokeWidth={2.2} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}

function LevelCard({ state }: { state: AppState }) {
  const xp = computeXp(state).total;
  const { level, current, next } = levelInfo(xp);
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="flex items-baseline justify-between">
        <span className="font-pixel text-xs uppercase tracking-wide text-muted">Level {level}</span>
        <span className="text-xs font-semibold text-xp">{xp} XP</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label={`Level ${level} progress`} aria-valuemin={0} aria-valuemax={next} aria-valuenow={current}>
        <div className="h-full rounded-full bg-xp" style={{ width: `${Math.round((current / next) * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-[0.7rem] text-faint">
        {next - current} XP to level {level + 1}
      </p>
    </div>
  );
}

function LevelChip({ state }: { state: AppState }) {
  const xp = computeXp(state).total;
  const { level } = levelInfo(xp);
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold">
      <span className="font-pixel text-[0.65rem] uppercase text-muted">Lv {level}</span>
      <span className="text-xp">{xp} XP</span>
    </span>
  );
}

function Banner({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-ink">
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
