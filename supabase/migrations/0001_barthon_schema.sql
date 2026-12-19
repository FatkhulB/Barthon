-- Barthon Personal Bootcamp & Cloud Sync Schema (Idempotent DDL)
-- All tables are prefixed with bt_ for collision-free Postgres co-tenancy.

create extension if not exists "pgcrypto";

create table if not exists public.bt_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default 'Barthon Learner',
  style_mode text not null default 'concise' check (style_mode in ('concise', 'typed')),
  os_keymap text not null default 'mac' check (os_keymap in ('win', 'mac')),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  audio_enabled boolean not null default false,
  reduced_motion boolean not null default false,
  leaderboard_opt_in boolean not null default false,
  preferences_updated_at timestamptz,
  selected_tier smallint not null default 0 check (selected_tier between 0 and 5),
  preferred_mode text not null default 'tutorial' check (preferred_mode in ('tutorial', 'challenge')),
  onboarding_completed boolean not null default false,
  learner_profile_updated_at timestamptz,
  completed_labs jsonb not null default '[]'::jsonb,
  fixed_clinic_bugs jsonb not null default '[]'::jsonb,
  placement_bonus jsonb not null default '{}'::jsonb,
  xp_total integer not null default 0,
  streak_current integer not null default 0,
  longest_streak integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.bt_sync_logs (
  user_id uuid not null references public.bt_users(id) on delete cascade,
  client_sync_id text not null,
  summary_json jsonb not null,
  processed_at timestamptz not null default now(),
  primary key (user_id, client_sync_id)
);

create table if not exists public.bt_user_mission_progress (
  user_id uuid not null references public.bt_users(id) on delete cascade,
  mission_id text not null,
  best_stars smallint not null default 0 check (best_stars between 0 and 3),
  best_efficiency_score integer not null default 0,
  attempts_count integer not null default 0,
  first_completed_at timestamptz,
  last_attempt_at timestamptz not null default now(),
  primary key (user_id, mission_id)
);

create table if not exists public.bt_mission_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.bt_users(id) on delete cascade,
  local_attempt_id text not null,
  mission_id text not null,
  submitted_code text not null default '',
  diagnostics jsonb not null default '[]'::jsonb,
  stars_earned smallint not null default 0,
  duration_ms integer not null default 0,
  hints_used smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, local_attempt_id)
);

create table if not exists public.bt_spaced_repetition_items (
  user_id uuid not null references public.bt_users(id) on delete cascade,
  concept_key text not null,
  stability real not null default 1,
  interval_days integer not null default 1,
  next_review_at timestamptz not null default now(),
  last_quality text not null default 'slow_correct',
  review_count integer not null default 0,
  primary key (user_id, concept_key)
);

create table if not exists public.bt_saved_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.bt_users(id) on delete cascade,
  mission_id text not null,
  snapshot_json jsonb not null,
  snapshot_hash text not null,
  is_conflict_archive boolean not null default false,
  updated_at timestamptz not null default now()
);

create unique index if not exists bt_saved_drafts_active_uniq
  on public.bt_saved_drafts (user_id, mission_id)
  where (is_conflict_archive = false);

create table if not exists public.bt_dojo_records (
  user_id uuid not null references public.bt_users(id) on delete cascade,
  arena_slug text not null,
  best_score integer not null default 0,
  best_combo integer not null default 0,
  best_time_ms integer not null default 0,
  accuracy_pct integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, arena_slug)
);

create table if not exists public.bt_daily_activity_log (
  user_id uuid not null references public.bt_users(id) on delete cascade,
  date_key text not null,
  xp_earned integer not null default 0,
  sessions_count integer not null default 0,
  primary key (user_id, date_key)
);

create table if not exists public.bt_mock_exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.bt_users(id) on delete cascade,
  local_exam_id text not null,
  seed text not null,
  score_pct integer not null,
  stars_breakdown jsonb not null,
  radar_snapshot jsonb not null,
  completed_at timestamptz not null default now(),
  unique (user_id, local_exam_id)
);
