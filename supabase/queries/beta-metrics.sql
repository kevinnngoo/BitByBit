-- Beta metrics. Run in the Supabase dashboard's SQL editor (it uses the owner role, so it can read
-- the tables the app can't). Everything here is aggregate: no row identifies a person or device.

-- 1. Daily totals for the last 30 days, one column per event.
select day,
       sum(count) filter (where event = 'active_day')            as active_devices,
       sum(count) filter (where event = 'active_day_installed')  as installed_app_devices,
       sum(count) filter (where event = 'new_profile')           as new_people,
       sum(count) filter (where event = 'daily_challenge_done')  as daily_challenges,
       sum(count) filter (where event = 'habit_logged')          as habits_logged,
       sum(count) filter (where event = 'practice_done')         as practice_sessions,
       sum(count) filter (where event = 'session_logged')        as coding_sessions,
       sum(count) filter (where event = 'returned_day_1')        as returned_day_1,
       sum(count) filter (where event = 'returned_week_2')       as returned_week_2,
       sum(count) filter (where event = 'returned_month_2')      as returned_month_2
from public.metric_daily
where day > current_date - 30
group by day
order by day desc;

-- 2. Rough retention: of the people who started on a given day, how many came back
--    the next day (D1) and during their second week (D7-13). Counts are per device.
select s.day as started_on,
       s.count as started,
       d1.count as came_back_next_day,
       (select sum(count) from public.metric_daily w
         where w.event = 'returned_week_2' and w.day between s.day + 7 and s.day + 13) as active_in_week_2_upper_bound
from public.metric_daily s
left join public.metric_daily d1 on d1.event = 'returned_day_1' and d1.day = s.day + 1
where s.event = 'new_profile'
order by s.day desc;
-- Week-2 numbers count devices active on any day that week, so a person active on several
-- days counts more than once. Treat it as an upper bound while the beta is small.

-- 3. Errors, most frequent first.
select day, count, message, source, route, release, last_seen
from public.client_errors
where day > current_date - 14
order by count desc, last_seen desc
limit 50;

-- 4. Feedback, newest first. Shows the sign-in email so you can reply; guests have none.
select f.created_at, f.kind, f.message, f.question_id, coalesce(u.email, '(guest)') as sender
from public.feedback f
left join auth.users u on u.id = f.user_id
order by f.created_at desc
limit 100;

-- 5. Signed-in testers: who has synced, and when they were last active.
select u.email, u.created_at as invited_at, u.last_sign_in_at, s.updated_at as last_synced
from auth.users u
left join public.user_state s on s.user_id = u.id
order by s.updated_at desc nulls last;
