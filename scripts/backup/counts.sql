-- Row counts recorded with every backup and checked after every restore.
-- Prints one JSON object. Contains no personal data.
select json_build_object(
  'auth_users',      (select count(*) from auth.users),
  'auth_identities', (select count(*) from auth.identities),
  'user_state',      (select count(*) from public.user_state),
  'entitlements',    (select count(*) from public.entitlements),
  'feedback',        (select count(*) from public.feedback),
  'metric_daily',    (select count(*) from public.metric_daily),
  'client_errors',   (select count(*) from public.client_errors)
);
