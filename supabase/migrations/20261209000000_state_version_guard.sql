-- Refuse to replace a saved state with one from an older data format.
--
-- State v3 adds journal entries and deletion records (tombstones). An outdated app would drop those
-- fields when saving, so save_state now rejects any document whose `version` is lower than the stored
-- one (errcode 22023). Clients already refuse to parse newer data; this is the server-side backstop.
-- Same signature, so existing grants (execute for authenticated only) are kept.

create or replace function public.save_state(p_state jsonb, p_expected_revision integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_revision integer;
  stored_version integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select (state->>'version')::integer into stored_version
    from public.user_state
   where user_id = uid;

  if stored_version is not null
     and jsonb_typeof(p_state->'version') = 'number'
     and (p_state->>'version')::integer < stored_version then
    raise exception 'state version downgrade' using errcode = '22023';
  end if;

  if p_expected_revision = 0 then
    insert into public.user_state (user_id, state)
    values (uid, p_state)
    on conflict (user_id) do nothing
    returning revision into new_revision;
  else
    update public.user_state
       set state = p_state, revision = revision + 1, updated_at = now()
     where user_id = uid and revision = p_expected_revision
    returning revision into new_revision;
  end if;

  if new_revision is null then
    raise exception 'revision conflict' using errcode = '40001';
  end if;
  return new_revision;
end;
$$;
