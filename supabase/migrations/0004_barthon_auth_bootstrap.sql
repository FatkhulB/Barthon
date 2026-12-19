-- Barthon Auth Bootstrap Trigger & Backfill (Idempotent)

create schema if not exists private;
revoke all on schema private from anon, authenticated, public;

create or replace function private.bt_safe_display_name(raw_meta jsonb, raw_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(
    coalesce(
      nullif(btrim(raw_meta->>'full_name'), ''),
      nullif(btrim(raw_meta->>'name'), ''),
      nullif(
        btrim(initcap(regexp_replace(split_part(coalesce(raw_email, ''), '@', 1), '[0-9._-]+', ' ', 'g'))),
        ''
      ),
      'Barthon Learner'
    ),
    60
  );
$$;

create or replace function private.bt_handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.bt_users (id, email, display_name)
  values (
    new.id,
    coalesce(nullif(btrim(new.email), ''), new.id::text || '@local.barthon'),
    private.bt_safe_display_name(new.raw_user_meta_data, new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_bq on auth.users;
create trigger on_auth_user_created_bq
  after insert on auth.users
  for each row
  execute function private.bt_handle_new_auth_user();

insert into public.bt_users (id, email, display_name)
select
  au.id,
  coalesce(nullif(btrim(au.email), ''), au.id::text || '@local.barthon'),
  private.bt_safe_display_name(au.raw_user_meta_data, au.email)
from auth.users au
left join public.bt_users bu on bu.id = au.id
where bu.id is null
on conflict (id) do nothing;
