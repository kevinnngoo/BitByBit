/**
 * Turns a browser error into a report with nothing personal in it: emails, tokens, ids and
 * other sites' URLs are masked, query strings and hashes dropped, and everything is truncated.
 * Pure so it can be tested; `origin` is this site's origin.
 */
export interface ErrorReport {
  fingerprint: string;
  message: string;
  source: string | null;
  route: string;
}

const MAX = 300;

export function scrubText(text: string, origin: string): string {
  return text
    .replace(/https?:\/\/[^\s)'",]+/g, (raw) => {
      try {
        const url = new URL(raw);
        return url.origin === origin ? url.pathname + (raw.match(/(:\d+){1,2}$/)?.[0] ?? "") : "[url]";
      } catch {
        return "[url]";
      }
    })
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\beyJ[\w-]*\.[\w-]+\.[\w-]+/g, "[token]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]")
    .replace(/\b(sk|pk|rk|sb)_(live|test|secret|publishable)_\w+/g, "[key]")
    .slice(0, MAX);
}

/** The first stack frame from this site, as "path:line:col"; frames from extensions or other sites are skipped. */
export function firstOwnFrame(stack: string | undefined, origin: string): string | null {
  if (!stack) return null;
  for (const line of stack.split("\n")) {
    const m = line.match(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/);
    if (!m) continue;
    try {
      const url = new URL(m[1]);
      if (url.origin === origin) return `${url.pathname}:${m[2]}:${m[3]}`.slice(0, MAX);
    } catch {
      // not a URL
    }
  }
  return null;
}

/** Short stable hash so repeats of the same error are counted, not stored again. */
export function fingerprint(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Builds a report, or null when the error didn't come from this site's code. */
export function buildErrorReport(input: { message: string; stack?: string; filename?: string }, origin: string, pathname: string): ErrorReport | null {
  const source = firstOwnFrame(input.stack, origin) ?? (input.filename ? firstOwnFrame(`${input.filename}:0:0`, origin) : null);
  if (!source) return null;
  const message = scrubText(input.message || "Unknown error", origin) || "Unknown error";
  return {
    fingerprint: fingerprint(`${message.replace(/\d+/g, "#")}|${source.replace(/:\d+:\d+$/, "")}`),
    message,
    source,
    route: scrubText(pathname, origin).slice(0, 100),
  };
}
