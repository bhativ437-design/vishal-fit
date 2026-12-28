-- Personall Fitness — Phase 1 Multi-User PostgreSQL Schema & Row-Level Security (RLS)
-- Target: Supabase PostgreSQL (Free Tier Compatible, Zero Additional Cost)
-- Principle: Default-deny on all user-owned tables; least-privilege roles; trusted server role table.

create extension if not exists "pgcrypto";

-- 1. Trusted role assignments (never directly writable by authenticated clients)
create type public.app_role as enum (
  'guest',
  'registered_user',
  'founder',
  'administrator',
  'future_trainer',
  'future_gym_manager'
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'registered_user',
  assigned_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

create policy "Users can read own role only"
  on public.user_roles for select
  using (auth.uid() = user_id);

-- 2. Controlled registration configuration (server-readable, admin-only write)
create table if not exists public.app_registration_config (
  id text primary key default 'global',
  mode text not null default 'founder_only'
    check (mode in ('disabled', 'founder_only', 'invite_only', 'closed_beta', 'public')),
  updated_at timestamptz not null default now()
);

alter table public.app_registration_config enable row level security;

create policy "Authenticated or anon can read registration mode"
  on public.app_registration_config for select
  using (true);

-- 3. Generic user-owned tables with strict RLS + record_version + idempotency_key
-- Domains: profiles, workouts, programmes, measurements, exercise_preferences,
-- equipment_profiles, habits, recovery_records, reports, coach_history, private_media, account_settings

create table if not exists public.user_profiles (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.account_settings (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.workouts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.programmes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.measurements (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.exercise_preferences (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.equipment_profiles (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.habits (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.recovery_records (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.reports (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.coach_history (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  record_version integer not null default 1,
  idempotency_key text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.private_media (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  record_version integer not null default 1,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Enable RLS and apply strict owner-only policies on every table
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_profiles',
    'account_settings',
    'workouts',
    'programmes',
    'measurements',
    'exercise_preferences',
    'equipment_profiles',
    'habits',
    'recovery_records',
    'reports',
    'coach_history',
    'private_media'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('create policy "%I_select_own" on public.%I for select using (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "%I_insert_own" on public.%I for insert with check (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "%I_update_own" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "%I_delete_own" on public.%I for delete using (auth.uid() = user_id);', tbl, tbl);
  end loop;
end $$;
