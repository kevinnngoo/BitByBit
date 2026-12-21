# Database backups

**What:** a daily, encrypted copy of the Supabase database in a private Backblaze B2 bucket. A weekly drill restores
the newest copy into a throwaway database and checks it.
**Cost:** $0. GitHub Actions is free for public repositories, and B2's free tier is 10 GB; the backups are a few KB today.
Set B2's spending cap to $0 (setup step 2) and a charge becomes impossible: uploads stop instead.
**Why:** the Supabase Free plan has no backups. `public.user_state` is the only cloud copy of each person's progress,
and `auth.users` holds the accounts.

| Piece | File |
| --- | --- |
| Daily backup + weekly restore drill | `.github/workflows/db-backup.yml` |
| Self-test: full dump → encrypt → restore → verify on fake data, no secrets | `.github/workflows/backup-selftest.yml` |
| Dump / restore / verify | `scripts/backup/dump.sh`, `restore.sh`, `verify.sh`, `counts.sql` |

## How it works

**Backup (daily, 07:17 UTC)**
1. `supabase db dump` writes `roles.sql`, `schema.sql` and `data.sql`. This is Supabase's supported format, and it
   includes `auth.users`. `counts.sql` records row counts in `counts.json`.
2. Sanity checks: the dump isn't empty, it has the `user_state` table, at least one user, and neither users nor
   `user_state` rows fell by more than half since the previous backup. Any of these fails the run, which catches a
   wiped or broken database before it overwrites good backups.
3. The files are packed and encrypted with [age](https://age-encryption.org) to two public keys: yours and the drill's.
4. Upload to `daily/`, plus `weekly/` on Sundays. Only the file name, size and checksum are printed.

**Restore drill (Sundays, 08:41 UTC)**
1. Fails if the newest backup is more than 36 hours old, which catches backups that silently stopped.
2. Decrypts it with the drill key and starts an empty Supabase database inside the runner.
3. Restores it in one transaction, then checks that:
   - every row count matches `counts.json`;
   - every public table still has row-level security on;
   - an anonymous user can't read `user_state`.
4. The runner is destroyed afterwards.

**Self-test (every PR that touches the scripts, the workflows or the migrations)**
1. Builds a database from the repository's migrations and adds fake users, progress and feedback.
2. Dumps it and runs the encrypt → decrypt round trip with a throwaway key.
3. Restores into a second empty database and verifies the result.

This proves the restore procedure works without touching production or any secret.

### Keys and who can read a backup

| Key | Where it lives | Can decrypt |
| --- | --- | --- |
| **Owner key** | Your password manager, plus one offline copy (USB stick). Never on GitHub or in chat. | Every backup. This is the real recovery key. |
| **Drill key** | GitHub secret `BACKUP_DRILL_IDENTITY` | Every backup. It exists so the drill can prove backups restore. |

The drill key doesn't widen exposure: anyone who could steal GitHub secrets could also steal `SUPABASE_DB_URL` and read
the live database directly. If you ever suspect a leak:
- rotate the database password and the drill key;
- back up again with the new keys;
- old backups stay readable with your owner key.

### Public repository

Anyone can read this repository's Actions logs. To keep that safe, the workflow:
- never prints data;
- never uploads artifacts;
- runs only on `schedule` and manual dispatch. Pull requests from forks can't trigger it or read its secrets.

GitHub also masks secret values in logs.

### Retention

B2 lifecycle rules handle deletion, not the workflow.

| Copy | Kept | Prefix |
| --- | --- | --- |
| Daily | 30 days | `daily/` |
| Weekly (Sundays) | 12 weeks | `weekly/` |

So a deleted account can survive in backups for up to 12 weeks. The privacy policy must say so.

### Failure notifications

- **A failed run:** GitHub emails the person who last changed the workflow's schedule, which is you. Check
  **github.com → Settings → Notifications → Actions**: "Notify me: Email" and "Only notify for failed workflows" on.
- **Backups stopped:** the weekly drill fails when the newest backup is over 36 hours old.
- **Optional dead-man's switch:** a free healthchecks.io check. It emails you if a day passes with no successful backup
  at all, which covers GitHub not running the schedule. Add its ping URL as the secret `BACKUP_HEALTHCHECK_URL`.
- **Disabled schedules:** GitHub turns off schedules in public repositories after 60 days without commits. The monthly
  check in `deploy-checklist.md` covers this.

## Setup (owner, about 30 minutes)

Nothing here goes in chat. Secrets go straight from your terminal or browser to GitHub.

### 1. Make the two encryption keys

In PowerShell, outside the repository:

```powershell
winget install FiloSottile.age
```

Open a new terminal so `age` is on your PATH, then:

```powershell
mkdir $HOME\bitbybit-backup-keys; cd $HOME\bitbybit-backup-keys
```
```powershell
age-keygen -o owner.key
```
```powershell
age-keygen -o drill.key
```

- **owner.key:**
  - Save the whole file's contents in your password manager as "BitByBit backup owner key".
  - Copy the file to a USB stick.
  - Losing it means losing access to backups once the drill key is rotated.
- **drill.key** goes to GitHub in step 4. After that, delete it locally.

### 2. Backblaze B2 account and bucket

1. Sign up at https://www.backblaze.com/sign-up/cloud-storage. The free tier needs no card.
2. **Caps & Alerts** (left menu): set every daily cap (storage, download, class B, class C) to **$0** and save. B2 then
   refuses anything that would cost money rather than charging you.
3. **Buckets → Create a Bucket:**
   - Name: unique, e.g. `bitbybit-db-backups-` plus 6 random characters.
   - Files in bucket: **Private**.
   - Default encryption: **Enable**. This is B2's own at-rest encryption, on top of age.
   - Object lock: **Disable**.
4. On the new bucket, **Lifecycle Settings → Use custom lifecycle rules**. Add three rules:

   | File path | Days till hide | Days till delete |
   | --- | --- | --- |
   | `daily/` | 30 | 1 |
   | `weekly/` | 84 | 1 |
   | `latest-counts.json` | (blank) | 1 |

5. Note the bucket's **Endpoint**, shown on the bucket card, e.g. `s3.us-east-005.backblazeb2.com`.
6. **Application Keys → Add a New Application Key:**
   - Name: `bitbybit-github-backup`.
   - Allow access to: **only this bucket**.
   - Type: **Read and Write**.
   - Leave the rest blank.

   B2 shows the `keyID` and `applicationKey` once. Keep that page open for step 4.

### 3. The database connection string

1. Supabase dashboard → project → **Connect** → **Session pooler**. GitHub runners have no IPv6, so the direct
   connection won't work. Copy the URI. It contains `[YOUR-PASSWORD]`.
2. If you don't know the database password: **Project Settings → Database → Reset database password**. This is safe:
   the app uses API keys, not this password. Store the new password in your password manager.

### 4. Add the GitHub secrets

In PowerShell in `C:\Users\kevin\bitbybit`, use `gh secret set`. It reads the value from a hidden prompt or a file,
so the value never appears on screen, in shell history or in chat.

**Database and B2 values.** Each command prompts for the value, hidden:

```powershell
gh secret set SUPABASE_DB_URL
```

Paste the step 3 URI with your password filled in.

```powershell
gh secret set B2_KEY_ID
```
```powershell
gh secret set B2_APP_KEY
```
```powershell
gh secret set B2_BUCKET
```

For `B2_BUCKET`, enter the bucket name only.

```powershell
gh secret set B2_ENDPOINT
```

For `B2_ENDPOINT`, add `https://` in front of the endpoint, e.g. `https://s3.us-east-005.backblazeb2.com`.

**Keys.** These are read from files. The first command takes the drill key's private half; the second takes both public keys:

```powershell
Get-Content $HOME\bitbybit-backup-keys\drill.key -Raw | gh secret set BACKUP_DRILL_IDENTITY
```
```powershell
@((age-keygen -y $HOME\bitbybit-backup-keys\owner.key), (age-keygen -y $HOME\bitbybit-backup-keys\drill.key)) -join "`n" | gh secret set BACKUP_AGE_RECIPIENTS
```

Then delete the local drill key. The owner key stays in your password manager and on the USB stick.

```powershell
Remove-Item $HOME\bitbybit-backup-keys\drill.key
```

Check what's set. Values are never shown, only names:

```powershell
gh secret list
```

### 5. First run and first drill

1. **Actions → DB backup → Run workflow**, with job **backup**. It should go green in about 2 minutes, and
   `daily/bitbybit-<date>.tar.gz.age` appears in the bucket.
2. Run it again with job **restore-drill**. Green means the backup decrypted, restored into an empty Supabase
   database, and matched its row counts.
3. Do one manual restore yourself with the owner key (below), so the procedure isn't new to you on a bad day.

## Restore procedure

Use it after data loss or corruption, or to move to a new project. A restore replaces everything written since the
backup, so prefer restoring into a **new** project.

You need `age` (step 1), the B2 web UI, and PostgreSQL's `psql`:

```powershell
winget install PostgreSQL.PostgreSQL.17
```

The installer asks for components; only "Command Line Tools" is needed.

1. **Freeze writes.** In Vercel, remove `NEXT_PUBLIC_SUPABASE_URL` from Production and redeploy. The app then runs in
   guest mode, and devices keep their local copies. Whatever devices changed since the backup is pushed again when sync
   returns.
2. **Download** the backup: B2 → Browse Files → `daily/` → the newest file before the problem started → Download.
3. **Decrypt** in a new empty folder:

   ```powershell
   age -d -i owner.key bitbybit-YYYY-MM-DD.tar.gz.age | tar -xzf -
   ```

   You now have `roles.sql`, `schema.sql`, `data.sql` and `counts.json`.
4. **Target:** create a new Supabase project (free) in the same region, and copy its Session pooler URI.
5. **Restore:**

   ```powershell
   psql "<target URI>" -X --single-transaction -v ON_ERROR_STOP=1 -f roles.sql -f schema.sql -c "SET session_replication_role = replica" -f data.sql
   ```

6. **Verify.** Run the counts query and compare the result with `counts.json`:

   ```powershell
   psql "<target URI>" -X -A -t -f C:\Users\kevin\bitbybit\scripts\backup\counts.sql
   ```

7. **Re-apply deletions.** Delete again any account deleted since the backup date. Supabase Auth logs show `user_deleted` events.
8. **Point the app at it:**
   - In Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.
   - In Supabase, set the Auth Site URL, redirect URLs and custom SMTP, and turn sign-ups off.
   - Update the `SUPABASE_DB_URL` secret.
   - Redeploy.
9. **Unfreeze**, then watch `client_errors` and the sync status for an hour.

Everyone has to sign in again after a move to a new project. Their devices' local data then merges back through normal sync.

## Limits

- Up to 24 hours of cloud writes can be lost; devices usually still hold them.
- If `auth.users` columns differ between the hosted project and a newer local Supabase image, the drill will fail.
  That's a real signal: update `SUPABASE_CLI_VERSION` in the workflow.
- Supabase Storage isn't used, so it isn't backed up.
- Losing both keys makes the backups unreadable.
