# 3. Guest feedback without opening the table

2026-12-28. Code: `supabase/migrations/20261228000100_guest_feedback.sql`.

## The problem

Guests are most of the beta, and they couldn't report anything. But a form that anyone can post to gets abused, and guests have no account to limit.

## What we chose

Guests can call one function, `submit_guest_feedback`, and nothing else. It allows:

- 10 messages a day per network,
- 200 a day from all guests together.

**Counting without keeping addresses.** The function hashes the IP address with a random key and stores only the hash. The key changes daily. A
plain hash wouldn't be private: there are only about 4 billion IPv4 addresses, so anyone could hash them all and compare. Without the key
that doesn't work, and the key is deleted with the counts. Backups skip both tables.

**Which address.** We read `cf-connecting-ip`, set by Cloudflare in front of Supabase. `x-forwarded-for` can begin with anything the caller
types. For IPv6 we count the whole /64 block, because one home connection has billions of billions of addresses.

**Counting safely.** Counters go up first and are checked after, in one transaction. Checking first would let two simultaneous requests both
pass.

## Turned down

- **A limit in the browser.** Anyone can skip it by calling the API directly.
- **A CAPTCHA.** Another company's script on every visit, for a problem we don't have yet. It's the next step if the caps get hit.
- **Asking guests for an email.** It would let us reply, but we'd be collecting personal data from people who chose not to sign up.

## Limits to know about

- Someone using many networks can use up the 200, and other guests then can't send until the next day (UTC). Signed-in users aren't affected.
- People behind one shared address, such as a campus, share the 10.

## The lesson

Limits belong where the data is written. The client can explain a limit, but it can't enforce one.
