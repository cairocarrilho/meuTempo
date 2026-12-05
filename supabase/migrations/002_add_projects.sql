-- Migration: add projects and associate work sessions with an optional project.
-- Run once in the Supabase SQL Editor after schema.sql.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text check (description is null or char_length(description) <= 240),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.projects enable row level security;

grant select, insert, update, delete on table public.projects to authenticated;

alter table public.work_sessions
  add column if not exists project_id uuid
  references public.projects (id) on delete set null;

create index if not exists work_sessions_project_started_idx
  on public.work_sessions (project_id, started_at desc);

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'Users can read their own projects'
  ) then
    create policy "Users can read their own projects"
      on public.projects for select
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'Users can create their own projects'
  ) then
    create policy "Users can create their own projects"
      on public.projects for insert
      to authenticated
      with check ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'Users can update their own projects'
  ) then
    create policy "Users can update their own projects"
      on public.projects for update
      to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'Users can delete their own projects'
  ) then
    create policy "Users can delete their own projects"
      on public.projects for delete
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end
$$;
