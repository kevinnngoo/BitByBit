# BitByBit

**Become a better developer, five minutes at a time.**

A daily learning habit app for developers: five-question Java challenges with real explanations,
flexible minimum/full goals, schedule-aware streaks, and a pixel Bit Calendar.

Current state: a working local prototype (guest mode, data in the browser). See `docs/ROADMAP.md`.

## Getting started
Requirements: Node 22+, npm. Optional: JDK 17+ to verify questions.

```bash
npm install
npm run dev            # http://localhost:3000
```

## Scripts
| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Typecheck, lint, unit tests, production build |
| `npm test` | Unit tests (Vitest) |
| `npm run verify:questions` | Compile and run every question check with `javac`/`java` |
| `npm run build && npm run test:e2e` | End-to-end tests (Playwright). Run `npx playwright install chromium` first, or set `PW_CHANNEL=chrome` |

## Docs
- `CLAUDE.md`: working rules for AI-assisted development
- `docs/PRODUCT_VISION.md`, `docs/ROADMAP.md`, `docs/BACKLOG.md`, `docs/ARCHITECTURE.md`
- `CHANGELOG.md`

## Adding questions
Add to `src/content/java-questions.ts`. Code questions need `checks` (expected stdout, exception,
compiles, or compile error). Run `npm run verify:questions` before committing.
