# Production deploy: smoke test and rollback

Production is `main` → Vercel project `bitbybit` → https://bitbybit-fawn.vercel.app, with Supabase `osyxikcnefwqnekfcigm`.
A merge to `main` deploys automatically. Merging needs the owner's approval.

## Before merging

- [ ] CI is green on the PR (typecheck, lint, unit tests, question/DB verification, build, Playwright).
- [ ] The Vercel **preview** for the PR loads. It uses production Supabase, so look but don't sign in as a real user there unless the change needs it.
- [ ] Migrations: if the PR adds files in `supabase/migrations/`:
  - apply them to production **before** merging;
  - check `list_migrations` and the advisors;
  - make sure the old app still works with the new schema (additive changes only).
- [ ] Data format: if the PR raises `AppState.version`, a rollback will leave newer data that the old app can't save
  (the server refuses downgrades with 22023 and the old app shows "Reload"). Plan a forward fix instead of a rollback.
- [ ] Note the current production deployment URL (**Vercel → Deployments → Production**). That's the rollback target.

## Smoke test (about 10 minutes, right after the deploy is "Ready")

Use a private window for the logged-out checks and your normal browser for your account. Don't change real data.
Only look at it, and use the guest checks for anything that writes.

**Server and headers**

```powershell
foreach ($p in "/", "/today", "/habit", "/sign-in", "/privacy", "/terms", "/manifest.webmanifest", "/sw.js") { "{0} {1}" -f $p, (Invoke-WebRequest -UseBasicParsing "https://bitbybit-fawn.vercel.app$p").StatusCode }
```
```powershell
(Invoke-WebRequest -UseBasicParsing https://bitbybit-fawn.vercel.app/).Headers | Select-Object -Property X-Robots-Tag, X-Frame-Options, Content-Security-Policy, X-Content-Type-Options
```

- [ ] Every route returns 200.
- [ ] `X-Robots-Tag: noindex, nofollow` is present, until launch.
- [ ] `X-Frame-Options: DENY` and `frame-ancestors 'none'` are present.

**Guest (private window)**
- [ ] The landing page loads. "Get started" completes onboarding and the first daily challenge opens.
- [ ] Answer one question. Reload, and the answer is still there.
- [ ] Profile → Export data downloads a JSON file. Profile → Import a backup with that file says "Everything in it is already on this device".
- [ ] The browser console has no errors (DevTools → Console).
- [ ] Close the private window. That discards the test data.

**Your account (read-only)**
- [ ] Open `/today` signed in. The account card on Profile says **Synced**, and XP, Level and the Bit Calendar look the same as before the deploy.
- [ ] Open a habit page and the journal. Entries are there.
- [ ] If you have a second device, open it. It syncs without errors, and nothing disappears or duplicates.

**Installed app (phone)**
- [ ] Open the installed BitByBit app. It picks up the new version within one launch: the service worker is network-first for pages.
- [ ] Turn on airplane mode and reopen. Today still loads from cache.

**Backend (Claude can run these read-only)**
- [ ] `client_errors` has no new fingerprints since the deploy.
- [ ] `user_state` revisions keep moving for active users, with no burst of identical revisions (which would point to a sync loop).
- [ ] Supabase advisors show no new warnings.

## Rollback

Choose the fastest safe option.

### A. Instant rollback (code-only problems, 1 minute)

1. Go to **Vercel → bitbybit → Deployments**, find the previous production deployment, then **⋯ → Instant Rollback**.
   Hobby can roll back to the deployment right before the current one. Older ones need option B.
2. Vercel then stops auto-promoting new `main` deploys until you **undo the rollback** or promote a deployment by hand. Don't forget this step once the fix is in.
3. Re-run the "Server and headers" and "Your account" smoke checks against the rolled-back version.

### B. Revert commit (any age; about 5 minutes including CI)

```powershell
git revert -m 1 <merge-commit-sha>
```
```powershell
git push origin main
```

Pushing to `main` needs the owner's approval, like any production deploy.

### C. Data problems

Code rollback doesn't undo data. If bad data reached `user_state`:

1. Freeze writes (backup runbook, step 1).
2. Decide between a targeted fix (SQL on the affected rows, reviewed first) and a restore from backup (`docs/operations/backups.md`).
   Devices keep their own copies and push them again when sync resumes, so a restore loses little.

### What a rollback can't fix

- Applied migrations: they're forward-only. Write a follow-up migration instead of editing an old one.
- A raised `AppState.version`: see "Before merging".
- Stripe webhooks or settings changed in dashboards: roll those back in the dashboard.

## Monthly

- [ ] **Actions:** "DB backup" ran daily and "restore-drill" passed this month (once backups are enabled).
- [ ] **Supabase:** the project isn't paused, and its usage is under the free limits (database 500 MB, MAU).
- [ ] **Dependencies:** `npm audit --omit=dev` shows 0 vulnerabilities.
