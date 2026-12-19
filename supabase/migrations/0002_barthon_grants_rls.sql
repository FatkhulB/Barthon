-- Barthon Grants, Covering Indexes & Strict Row-Level Security (Idempotent)

grant usage on schema public to authenticated, service_role;

revoke select, insert, update, delete, truncate on
  public.bt_users,
  public.bt_sync_logs,
  public.bt_user_mission_progress,
  public.bt_mission_attempts,
  public.bt_spaced_repetition_items,
  public.bt_saved_drafts,
  public.bt_dojo_records,
  public.bt_daily_activity_log,
  public.bt_mock_exam_sessions
from anon, public;

grant select, insert, update, delete on
  public.bt_users,
  public.bt_sync_logs,
  public.bt_user_mission_progress,
  public.bt_mission_attempts,
  public.bt_spaced_repetition_items,
  public.bt_saved_drafts,
  public.bt_dojo_records,
  public.bt_daily_activity_log,
  public.bt_mock_exam_sessions
to authenticated, service_role;

create index if not exists bt_sync_logs_user_id_idx
  on public.bt_sync_logs (user_id);

create index if not exists bt_mock_exam_sessions_user_id_completed_idx
  on public.bt_mock_exam_sessions (user_id, completed_at desc);

create index if not exists bt_saved_drafts_user_mission_idx
  on public.bt_saved_drafts (user_id, mission_id);

alter table public.bt_users enable row level security;
alter table public.bt_sync_logs enable row level security;
alter table public.bt_user_mission_progress enable row level security;
alter table public.bt_mission_attempts enable row level security;
alter table public.bt_spaced_repetition_items enable row level security;
alter table public.bt_saved_drafts enable row level security;
alter table public.bt_dojo_records enable row level security;
alter table public.bt_daily_activity_log enable row level security;
alter table public.bt_mock_exam_sessions enable row level security;

drop policy if exists "bt_own_users" on public.bt_users;
create policy "bt_own_users" on public.bt_users
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "bt_own_sync_logs" on public.bt_sync_logs;
create policy "bt_own_sync_logs" on public.bt_sync_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_progress" on public.bt_user_mission_progress;
create policy "bt_own_progress" on public.bt_user_mission_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_attempts" on public.bt_mission_attempts;
create policy "bt_own_attempts" on public.bt_mission_attempts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_fsrs" on public.bt_spaced_repetition_items;
create policy "bt_own_fsrs" on public.bt_spaced_repetition_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_drafts" on public.bt_saved_drafts;
create policy "bt_own_drafts" on public.bt_saved_drafts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_dojo" on public.bt_dojo_records;
create policy "bt_own_dojo" on public.bt_dojo_records
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_activity" on public.bt_daily_activity_log;
create policy "bt_own_activity" on public.bt_daily_activity_log
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bt_own_mock_exams" on public.bt_mock_exam_sessions;
create policy "bt_own_mock_exams" on public.bt_mock_exam_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
