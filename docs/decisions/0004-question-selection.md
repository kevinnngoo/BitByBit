# 4. Questions at your level, and reviews on purpose

2026-12-28. Code: `src/domain/selection.ts` (what goes in a session), `src/domain/review.ts` (when a question comes back).

## The problem

The daily challenge ignored difficulty, so someone brand new to JavaScript got mostly medium questions on day one. Questions came back
because the bank had run out, not because reviewing them would help.

## What we chose

**Difficulty follows the learner, topic by topic.** Everyone starts a topic on Easy. Two different Easy questions right opens Medium. Three
Medium ones right opens Tricky. It goes by the latest answer, so a miss can move you back. People who choose "mix it all up" start at Medium.

**Topics open in order.** A topic waits until the ones it builds on have two right answers. Day one still mixes topics for variety.

**Reviews are scheduled.** A missed question comes back after 1 day, then 3, 7, 16 and 35 days as it's answered correctly. A miss starts it
over. A question answered right the first time is checked after 7 days. A daily has at most two reviews, marked "Review".

**Only answers on or after the due date count.** Getting a question right a minute after reading the explanation shows short-term memory, so it
doesn't move the schedule.

**When new questions run out**, the next topic opens before anything is repeated early.

## Why the schedule isn't stored

It's worked out from the answers we already keep, like XP and streaks. So there's no data to migrate, existing users got it immediately,
two devices always agree, and changing the gaps later is a one-line edit.

## Turned down

- **A full algorithm such as SM-2 or FSRS.** They tune the gaps from self-ratings or lots of data. We have neither, and fixed gaps are easy
  to explain and test. Revisit once there's real recall data (`docs/LEARNING_METRICS.md`).
- **Asking people to pick a difficulty.** Beginners can't judge it, and it's one more setting.
- **Locking content.** The library and lessons still offer everything. Only the automatic picks hold back.

## Did it work?

A simulation of 40 beginners over 30 daily challenges, same made-up learners before and after (selection and new questions together):

| | Python | JavaScript | SQL |
| --- | --- | --- | --- |
| New questions above Easy in the first 3 days | 70% → 18% | 78% → 25% | 56% → 21% |
| Questions shown before they were due for review | 56% → 0% | 54% → 0% | 59% → 0% |

This shows the rules do what they say. It doesn't show that people learn more. Only real answers can, which is what the learning metrics are for.

## The lesson

Work things out from what you already record when you can. And simulate rules like these over weeks: every one looks fine on day one.
