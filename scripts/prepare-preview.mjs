// Copies the static export (out/) to preview/ with paths that hosts reserving
// "_"-prefixed names accept: _next/ -> next-assets/, and drops optional files.
// Usage: npm run build:static && node scripts/prepare-preview.mjs
import { cpSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = "out";
const dest = "preview";
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
renameSync(join(dest, "_next"), join(dest, "next-assets"));
rmSync(join(dest, "_not-found"), { recursive: true, force: true });
for (const f of readdirSync(dest)) if (f.startsWith("__next.")) rmSync(join(dest, f));

const TEXT = /\.(html|txt|js|css|json)$/;
let rewritten = 0;
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (TEXT.test(name)) {
      const before = readFileSync(p, "utf8");
      const after = before.replaceAll("/_next/", "/next-assets/");
      if (after !== before) {
        writeFileSync(p, after);
        rewritten++;
      }
    }
  }
})(dest);
console.log(`preview/ ready; rewrote ${rewritten} files`);
