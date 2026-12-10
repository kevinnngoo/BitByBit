/**
 * After a deploy, a tab opened earlier can ask for code files that no longer exist.
 * Reloading fetches the new version; anything else is a real bug and gets the error screen.
 */
const STALE_BUILD = /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export function isStaleBuildError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return STALE_BUILD.test(error.name) || STALE_BUILD.test(error.message);
}

/** At most one automatic reload a minute, so a broken deploy can't trap the page in a reload loop. */
export const RELOAD_KEY = "bitbybit:stale-reload-at";
export function shouldReloadForStaleBuild(lastReloadAt: number | null, now: number): boolean {
  return lastReloadAt === null || now - lastReloadAt > 60_000;
}
