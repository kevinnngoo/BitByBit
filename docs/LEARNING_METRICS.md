# How we'll know if people are learning

Finishing challenges isn't learning. These numbers look for memory and progress. Run `supabase/queries/learning.sql` in the Supabase SQL editor
every two weeks during the beta.

| # | Question | Measure | Good sign | If not |
| --- | --- | --- | --- | --- |
| 1 | Do people remember? | Right answers when a question returns 7–15 days later | 80% or more of those right last time; 70% or more of those missed | Shorten the gaps, or rewrite explanations |
| 2 | Do they get better at new questions? | The same question, first try: people just starting vs. people past 75 answers | Later is at least 10 points higher | The topic order or the teaching needs work |
| 3 | Are the questions good? | First-try score per question, with problem reports | 35–95% right | Below 35%: read it, it may be unclear or wrong. Above 95%: maybe too easy |
| 4 | Did we make it worse? | Share of started dailies that get finished, by question bank version | No lower than before | Look at the questions where people stop |

The targets are starting guesses, not research results. Adjust them after the first month of real data.

Number 1 is the closest to "did they learn it". Number 2 matters most in the long run: remembering one question isn't the same as understanding
the topic, and doing better on *unseen* questions is better evidence.

## Before you trust a number

- **Wait for enough data.** Rows need at least 5 people to appear, and that's a privacy minimum, not proof. Treat anything under about 100 answers as a hint.
- **Only people with accounts are counted.** Guests' answers stay on their device.
- **People who stay may be the keen ones.** That flatters number 2. Compare the same people over time once there are enough.
- **There's no control group.** The old and new versions weren't shown to random groups, so a change could have other causes.

## Privacy

This uses answers already synced for people's accounts, and nothing new is collected. The results are totals, never one person's record. The privacy
page already says this information is used to provide and improve BitByBit.

## Every two weeks

1. Run the four queries and note the results with the date.
2. Read every question flagged in number 3, and everything reported.
3. Fix, and raise the question's `version` if its answer or meaning changed.
4. Ask two or three testers which explanation helped and which didn't. Numbers won't tell you why.
