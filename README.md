# BitByBit

**Become a better developer, five minutes at a time.**

A daily learning habit app for developers: five-question Java challenges with real explanations,
flexible minimum/full goals, schedule-aware streaks, and a pixel Bit Calendar.

Works with no backend (guest mode, data in the browser). Accounts and cloud sync turn on when
Supabase env vars are set. See `docs/ROADMAP.md`.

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
| `npm run build && npm run test:e2e` | End-to-end tests (Playwright). Run `npx playwright install chromium` first, or set `PW_CHANNEL=chrome` (or `PW_EXECUTABLE_PATH=/path/to/chrome`) |

## Enabling accounts (Supabase)
1. Create a Supabase project (the free tier is enough for a beta).
2. Run `supabase/migrations/*.sql` in the SQL editor (or `supabase db push`).
3. Auth → URL configuration: set the Site URL and add `https://<your-domain>/auth/callback`
   (and `http://localhost:3000/auth/callback` for development). Enable Email (magic link).
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Before inviting real users, configure custom SMTP in Supabase (the built-in sender is heavily rate limited).

## Docs
- `CLAUDE.md`: working rules for AI-assisted development
- `docs/PRODUCT_VISION.md`, `docs/ROADMAP.md`, `docs/BACKLOG.md`, `docs/ARCHITECTURE.md`
- `CHANGELOG.md`

## Adding questions
Add to `src/content/java-questions.ts`. Code questions need `checks` (expected stdout, exception,
compiles, or compile error). Run `npm run verify:questions` before committing.
