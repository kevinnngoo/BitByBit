# Plan: audit fixes, then the programming curriculum

Written 2026-12-28. Two projects, in separate pull requests. Payments stay off and the design system doesn't change.

## Project 1: audit findings (this pull request)

| Finding | Fix | Proof |
| --- | --- | --- |
| A sign-in link made by someone else could pull a guest's progress into their account | The link page names the account and waits. Separately, guest progress joins an account only after a yes. See [decision 1](../decisions/0001-sign-in-consent.md) | `engine.test.ts`, `auth-callback.test.tsx`, `e2e/accounts.spec.ts` |
| Browser roles held table permissions they didn't need | Revoke all, grant by name, new tables start closed. See [decision 2](../decisions/0002-least-privilege.md) | "least privilege" in `schema.verify.test.ts` lists every permission |
| Guests couldn't send feedback | A limited database function. See [decision 3](../decisions/0003-guest-feedback.md) | "guest feedback" in `schema.verify.test.ts`, `e2e/accounts.spec.ts` |
| Phone calendar opened months in the past | The calendar scrolls to the latest week itself | `bit-calendar.test.tsx`, `path-and-mobile.spec.ts` |
| Setup said a career goal picks your questions; nothing used it | Question removed. Saved goals are kept in old data but unused | |
| Account wording ignored that they're invite-only | One switch (`src/lib/signups.ts`) drives the wording everywhere | |
| Legal pages had unfilled placeholders | Placeholders removed; owner details live in `src/lib/legal.ts` | `legal-page.test.tsx` |
| The home page said AI isn't used to write questions, which wasn't true | Says questions are drafted with AI help and that code answers are run | |

**Release order:** apply both `20261228…` migrations to production (needs the owner's yes), then merge. The current app keeps
working with the new permissions, so there's no gap.

## Project 2: curriculum

### What the audit found

| | Questions | Per topic | Easy / Medium / Tricky | "Predict the output" |
| --- | --- | --- | --- | --- |
| Java | 118 | 4–8 | 43 / 62 / 13 | 68% |
| Python | 31 | 3–4 | 10 / 15 / 6 | 97% |
| JavaScript | 27 | 3 | 4 / 18 / 5 | 96% |
| SQL | 24 | 3 | 7 / 12 / 5 | 96% |

- **Coverage:** Python, JavaScript and SQL have exactly three questions for almost every topic.
- **Progression:** Python "Conditionals" and "Functions", JavaScript "Variables & types" and "Equality", and SQL "Joins" have no easy
  question. Python goes straight to mutable default arguments without ever asking what a function returns.
- **Repetition:** after about a week in those languages the daily challenge is mostly repeats, chosen because the bank ran out.
- **Correctness:** all the runnable answers pass. Explanations are sound but short (about 25 words) and rarely say why the tempting
  wrong answer is wrong.
- **Variety:** almost no "find the bug", "fill in the blank" or "which would you write" questions outside Java.

### Pull requests, in order

1. **Selection and review.** Ship this first, so new questions land in a system that uses them well.
   - Difficulty follows the learner. Beginners start with Easy; Medium unlocks per topic as answers come in right.
   - Spaced review replaces accidental repeats. A missed question returns after 1 day, then 3, 7, 16 and 35 days as it's answered
     correctly. A miss sends it back to 1 day. The schedule is computed from answer history, so saved data doesn't change and existing
     users get it at once.
   - A daily has at most two reviews, labelled as reviews. If a topic runs dry, the next topic opens before anything repeats early.
2. **Beginner Python**, 31 → about 75.
3. **Beginner JavaScript**, 27 → about 75, with a proper "Variables" and "Conditionals and loops" start.
4. **Beginner SQL**, 24 → about 65.
5. **Then** batches of 25–40 toward the long-term targets: Java 300, Python 250, JavaScript 250, SQL 200.

### What every question must have

- One idea, which the explanation teaches: the rule, how it applies here, and why the most tempting wrong answer fails.
- A runnable check wherever there's code (`npm run verify:questions`).
- Wrong options that come from real misconceptions.
- An original scenario. Never copied from a course or another site.
- A second read by a person before merge. Running code proves the answer, not that the question is clear or useful.

## Concerns

1. **1,000 questions is a lot to review.** That's 800 new ones. At two minutes each it's about 27 hours of human reading. The beginner batches
   remove the pain users feel today; use beta feedback to decide how far to go after that.
2. **The code checks don't cover teaching quality.** Question reports now work for guests, which helps, but a person should read each batch.
3. **Guest feedback can be spammed within its limits.** 200 a day is the ceiling. If that happens, the next step is a CAPTCHA.
4. **The legal pages are honest but not finished.** They still need the operator's name, a contact address, governing law and a legal review.
5. **The privacy page names today's email sender.** Update it when Resend replaces Supabase's built-in email.
