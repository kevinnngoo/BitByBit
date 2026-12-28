-- Is BitByBit helping people learn? Run in the Supabase dashboard's SQL editor.
-- What each number means, its target and its limits: docs/LEARNING_METRICS.md.
--
-- Uses the answer history of people with an account (guests' answers never leave their device).
-- Everything is aggregate, and a row appears only when at least 5 people are behind it.

-- 1. Do people remember? Questions answered again on a later day, by how long ago the last answer was.
with answers as (
  select s.user_id, x.answer->>'questionId' as question, (a.attempt->>'date')::date as day,
         (x.answer->>'correct')::boolean as correct,
         row_number() over (partition by s.user_id, x.answer->>'questionId', a.attempt->>'date' order by x.answer->>'answeredAt') as nth_that_day
  from public.user_state s
  cross join lateral jsonb_array_elements(s.state->'attempts') as a(attempt)
  cross join lateral jsonb_array_elements(a.attempt->'answers') as x(answer)
),
reviews as (
  select user_id, correct,
         day - lag(day) over w as gap,
         lag(correct) over w as was_correct
  from answers
  where nth_that_day = 1 -- a second try on the same day isn't memory
  window w as (partition by user_id, question order by day)
)
select case when was_correct then 'got it right last time' else 'missed it last time' end as before,
       case when gap <= 2 then '1-2 days' when gap <= 6 then '3-6 days' when gap <= 15 then '7-15 days' else '16+ days' end as last_seen,
       count(*) as reviews,
       count(distinct user_id) as people,
       round(100.0 * avg(correct::int)) as percent_right
from reviews
where gap is not null
group by 1, 2
having count(distinct user_id) >= 5
order by 1, min(gap);

-- 2. Do people get better at questions they've never seen? For each question, compares first answers from
--    people in their first 25 answers with first answers from people past 75. Same question, so its difficulty cancels out.
with answers as (
  select s.user_id, x.answer->>'questionId' as question, (x.answer->>'correct')::boolean as correct,
         row_number() over (partition by s.user_id order by x.answer->>'answeredAt') as nth_answer,
         row_number() over (partition by s.user_id, x.answer->>'questionId' order by x.answer->>'answeredAt') as nth_time
  from public.user_state s
  cross join lateral jsonb_array_elements(s.state->'attempts') as a(attempt)
  cross join lateral jsonb_array_elements(a.attempt->'answers') as x(answer)
),
per_question as (
  select question,
         avg(correct::int) filter (where nth_answer <= 25) as early,
         avg(correct::int) filter (where nth_answer > 75) as later
  from answers
  where nth_time = 1
  group by question
  having count(distinct user_id) filter (where nth_answer <= 25) >= 5
     and count(distinct user_id) filter (where nth_answer > 75) >= 5
)
select count(*) as questions_compared,
       round(100 * avg(early)) as percent_right_early,
       round(100 * avg(later)) as percent_right_later
from per_question;

-- 3. Which questions need work? First answers only, hardest first.
with answers as (
  select s.user_id, x.answer->>'questionId' as question, (x.answer->>'correct')::boolean as correct,
         row_number() over (partition by s.user_id, x.answer->>'questionId' order by x.answer->>'answeredAt') as nth_time
  from public.user_state s
  cross join lateral jsonb_array_elements(s.state->'attempts') as a(attempt)
  cross join lateral jsonb_array_elements(a.attempt->'answers') as x(answer)
)
select question,
       count(*) as people,
       round(100.0 * avg(correct::int)) as percent_right_first_time,
       (select count(*) from public.feedback f where f.question_id = a.question) as problem_reports,
       case when avg(correct::int) < 0.35 then 'too hard, unclear or wrong: read it'
            when avg(correct::int) > 0.95 then 'may be too easy'
            else 'ok' end as verdict
from answers a
where nth_time = 1
group by question
having count(distinct user_id) >= 5
order by percent_right_first_time;

-- 4. Guardrail: do people still finish their daily? Compares question bank versions (2 = the December 2026 curriculum).
select a.attempt->>'contentVersion' as bank_version,
       count(*) as dailies_started,
       count(distinct s.user_id) as people,
       round(100.0 * avg((a.attempt ? 'completedAt')::int)) as percent_finished
from public.user_state s
cross join lateral jsonb_array_elements(s.state->'attempts') as a(attempt)
where a.attempt->>'kind' = 'daily'
group by 1
having count(distinct s.user_id) >= 5
order by 1;
