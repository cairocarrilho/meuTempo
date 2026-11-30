create table if not exists public.work_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 120),
  status text not null default 'running'
    check (status in ('running', 'paused', 'completed')),
  started_at timestamptz not null default now(),
  segment_started_at timestamptz,
  paused_at timestamptz,
  ended_at timestamptz,
  elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0),
  created_at timestamptz not null default now(),
  constraint work_sessions_state_check check (
    (status = 'running' and segment_started_at is not null and ended_at is null and paused_at is null)
    or (status = 'paused' and segment_started_at is null and ended_at is null and paused_at is not null)
    or (status = 'completed' and segment_started_at is null and ended_at is not null and paused_at is null)
  )
);

create index if not exists work_sessions_user_started_idx
  on public.work_sessions (user_id, started_at desc);

create unique index if not exists work_sessions_one_open_per_user_idx
  on public.work_sessions (user_id)
  where status in ('running', 'paused');

alter table public.work_sessions enable row level security;

grant select, insert, update on table public.work_sessions to authenticated;

create policy "Users can read their own sessions"
  on public.work_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own sessions"
  on public.work_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own sessions"
  on public.work_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
