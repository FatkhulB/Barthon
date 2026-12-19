-- Barthon Opt-In Public Leaderboard Table, Private Math & SECURITY DEFINER Triggers

create schema if not exists private;
revoke all on schema private from anon, authenticated, public;

create or replace function private.compute_bt_level(xp integer)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  lvl integer := 1;
  threshold integer;
begin
  if xp is null or xp <= 0 then
    return 1;
  end if;
  while lvl < 99 loop
    threshold := round((100 * power((lvl + 1)::numeric, 1.5)))::integer;
    if threshold > xp then
      exit;
    end if;
    lvl := lvl + 1;
  end loop;
  return lvl;
end;
$$;

create or replace function private.bt_level_title(lvl integer)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if lvl >= 30 then return 'Barthon Architect';
  elsif lvl >= 20 then return 'Pipeline Alchemist';
  elsif lvl >= 15 then return 'Pandas Pro';
  elsif lvl >= 10 then return 'Dict Crafter';
  elsif lvl >= 5 then return 'Loop Runner';
  end if;
  return 'Script Rookie';
end;
$$;

create table if not exists public.bt_leaderboard_entries (
  user_id uuid primary key references public.bt_users(id) on delete cascade,
  display_name text not null default 'Barthon Learner',
  selected_tier smallint not null default 0 check (selected_tier between 0 and 5),
  xp_total integer not null default 0,
  level integer not null default 1 check (level between 1 and 99),
  level_title text not null default 'Script Rookie',
  streak_current integer not null default 0,
  longest_streak integer not null default 0,
  missions_completed integer not null default 0,
  total_stars integer not null default 0,
  completed_labs_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists bt_leaderboard_xp_rank_idx
  on public.bt_leaderboard_entries (xp_total desc, total_stars desc, streak_current desc, updated_at asc);

create index if not exists bt_leaderboard_tier_xp_idx
  on public.bt_leaderboard_entries (selected_tier, xp_total desc, total_stars desc, updated_at asc);

revoke all on public.bt_leaderboard_entries from anon, authenticated, public;
grant select on public.bt_leaderboard_entries to anon, authenticated;
grant select, insert, update, delete on public.bt_leaderboard_entries to service_role;

alter table public.bt_leaderboard_entries enable row level security;

drop policy if exists "bt_leaderboard_public_read" on public.bt_leaderboard_entries;
create policy "bt_leaderboard_public_read" on public.bt_leaderboard_entries
  for select to anon, authenticated
  using (true);

create or replace function private.bt_refresh_leaderboard_entry(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  opted boolean;
begin
  select u.leaderboard_opt_in into opted
  from public.bt_users u
  where u.id = target_user_id;

  if coalesce(opted, false) = false then
    delete from public.bt_leaderboard_entries where user_id = target_user_id;
    return;
  end if;

  insert into public.bt_leaderboard_entries (
    user_id, display_name, selected_tier, xp_total, level, level_title,
    streak_current, longest_streak, missions_completed, total_stars, completed_labs_count, updated_at
  )
  select
    u.id,
    coalesce(nullif(btrim(u.display_name), ''), 'Barthon Learner'),
    greatest(0, least(5, coalesce(u.selected_tier, 0))),
    greatest(0, coalesce(u.xp_total, 0)),
    lvl.v,
    private.bt_level_title(lvl.v),
    greatest(0, coalesce(u.streak_current, 0)),
    greatest(0, coalesce(u.longest_streak, 0)),
    coalesce(mp.c, 0),
    coalesce(mp.s, 0),
    case when jsonb_typeof(u.completed_labs) = 'array' then jsonb_array_length(u.completed_labs) else 0 end,
    now()
  from public.bt_users u
  cross join lateral (select private.compute_bt_level(greatest(0, coalesce(u.xp_total, 0))) as v) lvl
  left join lateral (
    select count(*) filter (where best_stars >= 1)::integer as c, coalesce(sum(best_stars), 0)::integer as s
    from public.bt_user_mission_progress where user_id = u.id
  ) mp on true
  where u.id = target_user_id and u.leaderboard_opt_in = true
  on conflict (user_id) do update set
    display_name = excluded.display_name,
    selected_tier = excluded.selected_tier,
    xp_total = excluded.xp_total,
    level = excluded.level,
    level_title = excluded.level_title,
    streak_current = excluded.streak_current,
    longest_streak = excluded.longest_streak,
    missions_completed = excluded.missions_completed,
    total_stars = excluded.total_stars,
    completed_labs_count = excluded.completed_labs_count,
    updated_at = now();
end;
$$;

create or replace function private.bt_trg_refresh_leaderboard_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.bt_refresh_leaderboard_entry(new.id);
  return null;
end;
$$;

drop trigger if exists bt_users_refresh_leaderboard on public.bt_users;
create trigger bt_users_refresh_leaderboard
  after insert or update of display_name, selected_tier, xp_total, streak_current, longest_streak, completed_labs, leaderboard_opt_in
  on public.bt_users
  for each row
  execute function private.bt_trg_refresh_leaderboard_user();

create or replace function private.bt_trg_refresh_leaderboard_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid;
begin
  if tg_op = 'DELETE' then
    perform private.bt_refresh_leaderboard_entry(old.user_id);
  else
    uid := new.user_id;
    perform private.bt_refresh_leaderboard_entry(uid);
  end if;
  return null;
end;
$$;

drop trigger if exists bt_progress_refresh_leaderboard on public.bt_user_mission_progress;
create trigger bt_progress_refresh_leaderboard
  after insert or update or delete
  on public.bt_user_mission_progress
  for each row
  execute function private.bt_trg_refresh_leaderboard_progress();
