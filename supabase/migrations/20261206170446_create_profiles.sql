create table public.profiles (
  id text primary key default (auth.jwt()->>'sub'),
  first_name text,
  last_name text,
  email text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated
  using ((select auth.jwt()->>'sub') = id);

create policy "insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.jwt()->>'sub') = id);

create policy "update own profile" on public.profiles
  for update to authenticated
  using ((select auth.jwt()->>'sub') = id)
  with check ((select auth.jwt()->>'sub') = id);