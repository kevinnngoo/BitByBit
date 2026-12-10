# Launch setup: sign-ups, email and legal pages

## 1. Verify public sign-ups are off

The app asks Supabase not to create accounts (`shouldCreateUser: false` in `src/sync/engine.ts`), but that is only a hint
from the browser. The anon key is public, so anyone can call the Auth API directly. The real control is a project setting.

### Check the setting

1. Open https://supabase.com/dashboard/project/osyxikcnefwqnekfcigm/auth/providers (**Authentication → Sign In / Providers**).
2. Under **User Signups**, **Allow new users to sign up** must be **off**.
3. While you're there, check that **Confirm email** is **on** (Email provider). With it off, anyone could claim an address they don't own.
4. Optional: **Authentication → Rate Limits**. Leave the defaults until custom SMTP is set up.

Invites still work with sign-ups off: **Authentication → Users → Invite user**.

### Prove it from outside

This calls the public sign-up endpoint exactly as an attacker would. Use an address you control that has **no**
BitByBit account (a `+` alias of your own email works). Copy the anon key from Vercel or `.env.local`; it isn't a secret.

```powershell
$anon = "<NEXT_PUBLIC_SUPABASE_ANON_KEY>"
Invoke-RestMethod -Method Post -Uri "https://osyxikcnefwqnekfcigm.supabase.co/auth/v1/signup" -Headers @{ apikey = $anon } -ContentType "application/json" -Body '{"email":"you+signupcheck@example.com","password":"Not-a-real-password-123!"}'
```

| Result | Meaning |
| --- | --- |
| Error 422 with `signup_disabled` ("Signups not allowed for this instance") | Sign-ups are off |
| A user object, or a "confirm your email" response | **Sign-ups are on.** Turn the setting off, then delete that user in **Authentication → Users** |

Then check the in-app path. Go to https://bitbybit-fawn.vercel.app/sign-in in a private window and enter the same
address. You should see "Accounts are invite-only during the beta…".

## 2. Custom email sender

### Why it's needed now, not at launch

Without custom SMTP, Supabase's built-in email:
- **only delivers to members of your Supabase organization**; everyone else gets `email_address_not_authorized`;
- is limited to a few messages an hour, with no delivery guarantee.

So no beta tester can receive a sign-in link or an invite until this is set up. It blocks the private beta.

### Requirements

- **A domain you own.** Senders need SPF/DKIM on a domain; free mailbox addresses (gmail.com and similar) can't be used as the From address.
  Use a subdomain for sign-in mail, e.g. `auth.yourdomain.com`, so it never shares reputation with marketing mail.
- **DNS records** at your registrar, which the provider generates:
  - SPF (TXT)
  - DKIM (TXT or CNAME)
  - a bounce/return-path record (MX or CNAME)
  - DMARC (TXT on `_dmarc`; start with `p=none`, move to `quarantine` once reports are clean)
- **SMTP settings in Supabase** (**Authentication → Emails → SMTP Settings**): host, port 465 or 587, user, password (stored in Supabase only), From `no-reply@auth.yourdomain.com`, sender name "BitByBit".
- **Templates:** plain, short, no marketing. The magic-link template should also include `{{ .Token }}` (the 6-digit code), which phase 2 uses for iPhone home-screen sign-in.
- **Rate limit:** Supabase starts custom SMTP at 30 messages an hour. Raise it in **Authentication → Rate Limits** before inviting a large group.

### Options and costs

Prices are approximate as of late 2026. Check each provider's pricing page before signing up.

| Provider | Free tier | Paid from | Notes |
| --- | --- | --- | --- |
| **Resend** (recommended) | ~3,000 emails/month, 100/day, 1 domain | ~$20/month for 50k | Supabase documents the setup; simplest DNS setup |
| Brevo | ~300 emails/day | ~$9/month | Free plan adds Brevo branding to some emails; check that it doesn't apply to SMTP transactional mail |
| Amazon SES | none (~$0.10 per 1,000) | pay as you go | Cheapest at scale; needs an AWS account and a request to leave the "sandbox" |
| Postmark | ~100/month (testing) | ~$15/month for 10k | Best deliverability reputation; overkill for a beta |
| ZeptoMail (Zoho) | small free credit | ~$2.50 per 10k | Pay per use, no monthly fee |

**Domain:** about $10–15 a year for a `.com` (Cloudflare Registrar and Porkbun sell at cost). Check the name and trademark first; this is already an open
owner task. You can point the domain at Vercel later for a nicer URL (free on Hobby).

**Expected recurring cost for the beta:** the domain only, about $1/month, because Resend's free tier covers far more sign-in emails
than 30 testers need. You'd pay for email only past ~100 sign-ins a day.

## 3. What I need from you for the privacy policy and terms

The pages are `src/app/privacy/page.tsx` and `src/app/terms/page.tsx`. They still have placeholders, and nothing should go to
paying users before a legal review. Please send:

**Who you are**
1. The legal name of the operator: you personally, or a business (name, type, registration country/state).
2. The contact email for privacy and support requests. A role address on your domain, e.g. `privacy@…`, is better than a personal one.
3. A postal address, if you'll sell to EU/UK users (often required). A virtual mailbox is fine.

**Where and to whom**
4. Governing law and jurisdiction (e.g. "State of …, USA").
5. Which markets you intend to serve at launch: US only, or also EU/UK/Canada/Australia. This decides GDPR/UK GDPR wording, the EU representative question, and the cookie and consent requirements.
6. Minimum age: 13 (US COPPA floor) or 16 (safest across the EU). Students make this relevant.

**Data practices to confirm**
7. Processors to list:
   - Supabase (database and auth, US East)
   - Vercel (hosting)
   - the email provider you pick
   - Backblaze or R2, if backups go there
   - Stripe, once billing is live
8. Retention:
   - Account data: until deletion.
   - Backups: up to 12 weeks after deletion, from the backup design.
   - Error reports and usage counters: they hold no user ids. Propose 12 months.
9. Whether you'll ever email users for anything besides sign-in (reminders, news). If so, opt-in wording and an unsubscribe process are needed.
10. How you'll answer data requests (export, deletion, correction), and within how many days. Profile already offers export and deletion.

**Commercial terms (needed before payments)**
11. Prices, the billing interval, and whether there's a free trial.
12. Refund policy: e.g. "no refunds for partial periods, cancel anytime", or "full refund within 14 days". EU/UK consumers have a 14-day withdrawal right unless they explicitly waive it at checkout for immediately supplied digital content.
13. Whether prices include tax. Stripe Tax can handle this.
14. Your stance on liability and warranties. A reviewer will adapt the standard wording.

**Review**
15. Who will review the documents: a lawyer, a service such as a startup legal clinic, or a vetted template provider. There's also the budget decision.
