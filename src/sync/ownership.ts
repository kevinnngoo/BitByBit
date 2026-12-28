/**
 * Local data belongs to the last account that synced on this device (recorded in sync meta),
 * or to nobody (guest data). Guest data joins an account only after the person agrees
 * (guestProgressNeedsConsent). Another account's
 * data never does: it is set aside so a shared browser can't mix two people's progress.
 */
export type LocalDataAction = "merge" | "set-aside";

export function localDataOnSignIn(owner: string | null, signingIn: string): LocalDataAction {
  return owner === null || owner === signingIn ? "merge" : "set-aside";
}

/** Guest progress exists and nobody owns it yet: ask before it goes into any account. */
export function guestProgressNeedsConsent(owner: string | null, localIsEmpty: boolean): boolean {
  return owner === null && !localIsEmpty;
}

/**
 * Another account's data is kept on the device under its owner's id, so it can be given back
 * (with any changes that hadn't synced) when that account signs in here again.
 */
export const SET_ASIDE_PREFIX = "bitbybit:set-aside:";
export const SET_ASIDE_DAYS = 30;

export function setAsideKey(owner: string, now: string): string {
  return `${SET_ASIDE_PREFIX}${owner}:${now}`;
}

function parseKey(key: string): { owner: string; at: string } | null {
  if (!key.startsWith(SET_ASIDE_PREFIX)) return null;
  const rest = key.slice(SET_ASIDE_PREFIX.length);
  const i = rest.indexOf(":");
  return i > 0 ? { owner: rest.slice(0, i), at: rest.slice(i + 1) } : null;
}

/** This account's set-aside copies, oldest first. */
export function setAsidesFor(keys: string[], owner: string): string[] {
  return keys
    .map((k) => ({ k, p: parseKey(k) }))
    .filter((x) => x.p?.owner === owner)
    .sort((x, y) => x.p!.at.localeCompare(y.p!.at))
    .map((x) => x.k);
}

/** Copies older than SET_ASIDE_DAYS: a shared device shouldn't keep someone's data forever. */
export function expiredSetAsides(keys: string[], now: string): string[] {
  const cutoff = Date.parse(now) - SET_ASIDE_DAYS * 86_400_000;
  return keys.filter((k) => {
    const p = parseKey(k);
    if (!p) return false;
    const at = Date.parse(p.at);
    return Number.isNaN(at) || at < cutoff;
  });
}

/** Every set-aside copy, for "Erase all data". */
export function allSetAsides(keys: string[]): string[] {
  return keys.filter((k) => parseKey(k) !== null);
}
