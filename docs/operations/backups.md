# Database backups (design, not yet enabled)

**Status:** proposed. Nothing runs yet. It needs three secrets and one storage account from the owner (see "Setup").
**Cost:** $0 at current size. It runs on free GitHub Actions minutes (the repository is public) and on a free storage tier.
**Why:** the Supabase Free plan has no backups and no point-in-time recovery. `public.user_state` is the only cloud copy of
each person's progress, and `auth.users` holds the accounts.

## What gets backed up

The backup uses `supabase db dump`, which is Supabase's supported wrapper around `pg_dump`. It produces three files that
restore cleanly into any Supabase project:

| File | Contents |
| --- | --- |
| `roles.sql` | Custom roles (none today, but future-proof) |
| `schema.sql` | Schemas, tables, functions, RLS policies, grants |
| `data.sql` | Rows (`--data-only --use-copy`), including `auth.users`/`auth.identities` and every `public` table |

A small `counts.json` records the row counts for `auth.users`, `public.user_state`, `public.entitlements`, `public.feedback`,
`public.metric_daily` and `public.client_errors` at dump time. Every restore test is checked against it.

Today the whole dump is a few kilobytes. At 1,000 active users it would be roughly 50–200 MB uncompressed, and well under
that compressed.

## How it works

The proposed workflow is `.github/workflows/db-backup.yml`.

```
daily 07:00 UTC (and on demand)
  └─ job "backup"
       1. supabase db dump → roles.sql, schema.sql, data.sql (+ counts.json via psql)
       2. sanity checks: files non-empty; counts.json has ≥ 1 user and ≥ 1 user_state;
          today's counts aren't less than half of yesterday's (catches an accidental wipe)
       3. tar + gzip → age-encrypt to the owner's PUBLIC key → bitbybit-YYYY-MM-DD.tar.gz.age
       4. upload to private object storage: daily/… and, on Sundays, weekly/…
       5. print only the file name, size and SHA-256 (never contents)
weekly, Sunday 08:00 UTC
  └─ job "restore-drill"
       1. download the newest backup and decrypt it with a dedicated drill key (see below)
       2. `supabase start` (a throwaway local Supabase inside the runner)
       3. psql --single-transaction: roles.sql, schema.sql, SET session_replication_role = replica, data.sql
       4. compare row counts with counts.json; run 3 RLS spot checks (anon can't read user_state, etc.)
       5. tear down; fail the job on any mismatch
```

### Encryption

- Backups are encrypted with [age](https://age-encryption.org) to two recipients:
  - the owner's offline key, which is the real recovery key, kept in a password manager and on a USB stick, and never on GitHub;
  - a separate drill key, held as a GitHub secret, used only so the weekly restore drill can decrypt.
- The workflow only ever sees public keys, plus the drill identity.
- If the drill key leaks, rotate it. Backups already taken stay readable with the owner key.
- Because the repository is **public**, Actions logs and artifacts can be read by any GitHub user. The workflow therefore:
  - never uploads backups as Actions artifacts;
  - never echoes data;
  - runs only on `schedule` and `workflow_dispatch`, never on `pull_request`, so forks can't reach the secrets.

### Storage and retention

| Option | Free tier | Notes |
| --- | --- | --- |
| **Backblaze B2** (recommended) | 10 GB storage | S3-compatible; lifecycle rules handle retention; a bucket-scoped application key limits the blast radius |
| Cloudflare R2 | 10 GB storage, free egress | S3-compatible; R2 asks for a payment method on file even for the free tier |
| A private GitHub repo | Free | No lifecycle rules, and history keeps deleted files forever. Not recommended for personal data |

Retention, enforced by bucket lifecycle rules, not by the workflow:

| Copy | Kept for | Prefix |
| --- | --- | --- |
| Daily | 30 days | `daily/` |
| Weekly (Sundays) | 12 weeks | `weekly/` |

So a deleted account can live on in backups for **up to 12 weeks**. The privacy policy must say so (see
`launch-setup.md`). After a restore, accounts that had been deleted since the backup was taken must be deleted again;
step 6 of the restore procedure covers this.

### Failure notifications

- GitHub emails the person who last changed the workflow's `schedule` whenever a scheduled run fails. That person should be the owner.
- The sanity checks turn a "successful but empty" dump into a failure.
- A missing run counts as a failure too: the restore drill fails if the newest backup is more than 36 hours old.
- Optional, free: a healthchecks.io check pinged at the end of each run. It emails you if no ping arrives in 26 hours, which covers GitHub not running the schedule at all.
- GitHub disables scheduled workflows in a public repository after 60 days with no repository activity. The drill job therefore checks the workflow is still enabled, and the deploy checklist includes a monthly glance at the Actions tab.

### Free-plan pausing

Supabase pauses Free projects after a period of inactivity. A daily database connection probably counts as activity, but
Supabase doesn't promise that. The backup job also makes one authenticated REST read so the project shows API activity.
If the project ever pauses, the dump step fails and you get an email.

## Setup (owner)

1. Install age, then run `age-keygen -o bitbybit-backup.key`. Store the file in your password manager and on offline media.
   Copy its public key (`age1…`).
2. Create a second, "drill" key the same way. Its private half becomes a GitHub secret.
3. Create a Backblaze B2 bucket (private) with the two lifecycle rules above, and an application key limited to that bucket.
4. In Supabase, go to **Connect** and copy the **Session pooler** URI. GitHub runners have no IPv6, so the direct connection won't work.
   Optional and safer: create a dedicated `backup_reader` role instead of using `postgres`.
5. Add the repository secrets:

   | Secret | Value |
   | --- | --- |
   | `SUPABASE_DB_URL` | Session pooler URI from step 4 |
   | `BACKUP_AGE_RECIPIENTS` | Both public keys, one per line |
   | `BACKUP_DRILL_IDENTITY` | The drill key's private half |
   | `B2_KEY_ID`, `B2_APP_KEY`, `B2_BUCKET`, `B2_ENDPOINT` | From step 3 |

6. Approve the workflow PR, run it once by hand (**Actions → DB backup → Run workflow**), then run the drill by hand.

## Restore procedure (tested by the weekly drill; do it by hand at least once)

Use this after data loss or corruption, or to move to a new project. Stop and think before restoring over the live
project: a restore replaces everything written since the backup.

1. **Freeze writes.** In Vercel, set `NEXT_PUBLIC_SUPABASE_URL` to an empty value and redeploy, or put the project in
   maintenance mode. The app then runs in guest mode, and people's devices keep their local copies. Local-first helps
   here: anything written on devices since the backup is pushed again once sync resumes.
2. **Fetch and decrypt:**

   ```powershell
   b2 file download b2://<bucket>/daily/bitbybit-YYYY-MM-DD.tar.gz.age backup.age
   ```
   ```powershell
   age -d -i bitbybit-backup.key backup.age | tar xz
   ```
3. **Pick the target.** Preferred: a **new** Supabase project, so the broken one stays available for investigation.
   Last resort: the same project, after `supabase db reset --linked`.
4. **Restore:**

   ```powershell
   psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command "SET session_replication_role = replica" --file data.sql --dbname "<target session pooler URI>"
   ```
5. **Verify:**
   - row counts equal `counts.json`;
   - `select count(*) from auth.users` looks right;
   - sign in as the owner on a preview deployment pointed at the target.
6. **Re-apply deletions.** Delete any account deleted since the backup date. Keep a list: Supabase Auth logs show `user_deleted`.
7. **Point the app at it.** If you used a new project:
   - update `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel;
   - update the Auth redirect URLs and custom SMTP settings;
   - update the Stripe webhook's Supabase key, if billing is on;
   - redeploy.
8. **Unfreeze**, then watch `client_errors` and the sync status for an hour.

Everyone signed in has to sign in again after moving to a new project, because sessions are tied to the project's JWT
secret. Their devices' local data then merges back in through normal sync.

## Not covered

- Point-in-time recovery: you can lose up to 24 hours of cloud writes, though devices usually still hold them.
- Supabase Storage objects: unused today.
- Encryption-key escrow: losing both the owner key and the drill key means the backups can't be read.
