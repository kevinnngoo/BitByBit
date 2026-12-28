# Controlled beta: owner guide

The goal of the beta is to learn whether BitByBit works as a desktop and mobile app people come back to,
before paying for native packaging or a public launch.

- **Production:** https://bitbybit-fawn.vercel.app (Vercel project `bitbybit`, Hobby plan).
- **Supabase project:** `osyxikcnefwqnekfcigm`.
- **Who can do what:**
  - Anyone with the link can use BitByBit as a guest.
  - Only people you invite can create an account.
  - Search engines are told not to index the site.
  - Payments stay off.

## 1. Supabase: Site URL and redirect URLs

Dashboard → Authentication → URL Configuration:

- **Site URL:** `https://bitbybit-fawn.vercel.app`
- **Redirect URLs** (add each):
  - `https://bitbybit-fawn.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback` (local development)

The app always asks Supabase to return to `<current site>/auth/callback`. If that URL isn't in the list, Supabase sends people to the Site URL instead and sign-in silently fails.

## 2. Test sign-in with your own email

Supabase's built-in email sender only delivers to members of your Supabase team, at about 2 emails an hour. That's enough to test with your own address before you set up Resend.

1. Open the production site and go to Profile, then Account. Enter your email and choose "Email me a link".
2. Open the link on the same device. You should land on "Signing you in…" and then on Profile. If this device has guest progress, choose "Add my progress". It then shows "Synced".

If you see "Email address not authorized", the address isn't on your Supabase team; use the one you signed up to Supabase with.

## 3. Invite-only registration

Two layers:

- **The app:** while `NEXT_PUBLIC_SIGNUPS_OPEN` is unset, the sign-in form only emails links to existing accounts. Anyone else sees that accounts are invite-only and that they can keep using BitByBit as a guest.
- **Supabase (the real lock):** Authentication → Sign In / Providers → turn off **Allow new users to sign up**. Keep the Email provider on.

**Inviting a tester:** Authentication → Users → Add user → **Send invitation**. They get an invite email, and the link asks them to confirm the account before signing in. If they already have progress on that device, the app also asks before adding it to the account. Invites to people outside your Supabase team need custom SMTP (section 4).

**Guests aren't affected.** Guest mode never signs in. It only stores progress in the browser and sends the anonymous counters in section 10.

**Opening sign-ups later:** turn the Supabase setting back on, set `NEXT_PUBLIC_SIGNUPS_OPEN=1` in Vercel, and redeploy.

## 4. Email delivery: Resend

Checked on Resend's and Supabase's sites on 2026-12-07.

| | Free | Pro |
|---|---|---|
| Price | $0/month | $20/month |
| Emails | 3,000 a month, at most 100 a day | 50,000 a month, no daily limit |
| Domains | 3 | 10 |
| Log retention | 30 days | |

- **You need a domain you own.** Resend only sends from a verified domain, so you can't send from a Gmail address. You'd buy a domain (usually around $10–15 a year for a `.com`), add it in Resend, and copy the DNS records Resend shows you into your domain's DNS. Resend recommends sending from a subdomain such as `auth.yourdomain.com`.
- **Supabase settings:** Authentication → Emails → SMTP Settings.
  - Host `smtp.resend.com`, port `465`.
  - Username `resend`; the password is a Resend API key.
  - Sender: something like `BitByBit <hello@auth.yourdomain.com>`.
- **Rate limit:** once custom SMTP is on, Supabase limits auth emails to 30 an hour. You can raise that under Authentication → Rate Limits.
- **Cost for a friends beta:** $0 for Resend, since the free plan easily covers dozens of testers. The domain is the only cost, and buying it needs your approval.

**Free stopgap with no domain:** Gmail's SMTP server (`smtp.gmail.com`, port 587) with a Google app password. It needs 2-step verification on that Google account, and the emails come from your Gmail address. It works for a handful of friends, but a real domain is needed before any public launch.

## 5. Guest-to-account migration and sync

1. **PC:** use BitByBit as a guest for a bit (finish the daily challenge, log a habit), then sign in and choose "Add my progress". Check that the guest progress is still there.
2. **Phone:** open the site, sign in with the same email, and check that the PC's progress appears.
3. **Phone:** log something. **PC:** switch back to the tab; it pulls changes when it regains focus, after up to 30 seconds. Check that it appears.
4. **Both offline:** edit on both while offline, reconnect, and check that both edits are kept.

## 6. PWA install, offline and updates

- **Install:**
  - Android Chrome: menu → Install app.
  - iPhone Safari: Share → Add to Home Screen.
  - Desktop Chrome or Edge: the install icon in the address bar.
- **Offline:** open the installed app once, turn on airplane mode, reopen it, and answer the daily challenge. Reconnect and check that it syncs.
- **Updates:** after a new deploy, close and reopen the app (on iPhone, fully close it). The new version loads. The service worker is never cached by the browser.

## 7. Account deletion, sign-out and permissions

- **Sign out:** removes this device's copy and keeps the account copy. Sign back in to check the data returns.
- **Delete account:** Profile, then Delete account. This permanently removes the account, synced data and feedback. Use a throwaway invited address to test it.
- **Database permissions:** covered by `npm run verify:questions`, which runs the real migrations in an in-process Postgres. The tests check that users can't read other users' data, can't write directly, can't read feedback or telemetry back, and can't call internal functions.

## 8. Search engines

- While `NEXT_PUBLIC_ALLOW_INDEXING` is unset, every page sends `noindex, nofollow` (a meta tag plus an `X-Robots-Tag` header), and `robots.txt` disallows everything.
- To launch, set it to `1` and redeploy.

## 9. Secrets and payments

- **Vercel env vars:** only the two public Supabase values are set: the URL, and the publishable key, which is designed to be public and protected by row-level security.
- **Not set:** no Stripe keys, no `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_BILLING_ENABLED` is off. Pricing shows early access, and the checkout API refuses requests.
- **Git:** `.env*` files are gitignored.
- **Vercel account:** turn on two-factor authentication.

## 10. Error monitoring and beta analytics (built in, no third parties)

Both write to Supabase through two functions. Nobody can read them back through the app; you read them in the SQL editor with `supabase/queries/beta-metrics.sql`. For whether people are learning, use `supabase/queries/learning.sql` (`docs/LEARNING_METRICS.md`).

- **Daily counters**, at most once per device per day:
  - active days, and active days in the installed app
  - new people
  - people coming back the next day, in week 2, and in month 2
  - daily challenges, habits logged, practice sessions, coding sessions

  No user or device ids, no IPs, and no content.
- **Error reports:** uncaught errors from BitByBit's own code, and nothing from browser extensions.
  - Emails, tokens, ids and other sites' links are removed first.
  - Repeats are counted, not stored again.
  - Each page load sends at most 5, and the database keeps at most 500 different errors a day.
- **Turning it off:** people can switch it off in Profile, under Your data. It's off automatically when the browser sends Global Privacy Control. The privacy page explains it.

## Feedback

- **In the app:** anyone, including guests, can send bugs, ideas and questions from Profile, then Feedback. A "Send beta feedback" link is in the sidebar on desktop and in the top bar on mobile.
- **Reading it:** query 4 in `beta-metrics.sql` lists feedback with each tester's email, so you can reply. Guest messages show "(guest)" and can't be answered.
- **Limits:** signed-in testers can send 20 an hour. Guests can send 10 a day per network and 200 a day in total.

## Before inviting testers

- [ ] Sections 1–3 are done in Supabase, and your own sign-in works.
- [ ] Custom SMTP is set up (section 4), or you've chosen the Gmail stopgap.
- [ ] Your details are filled in in `src/lib/legal.ts`: name, contact email and governing law.
- [ ] Two-factor authentication is on for Vercel, Supabase and GitHub.
- [ ] Note: Vercel's Hobby plan is for personal, non-commercial projects. A free beta is fine, but move to Vercel Pro before charging anyone.
