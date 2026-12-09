create table public.properties (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt()->>'sub'),
  name text not null,
  address text not null,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index on public.properties (user_id);

alter table public.properties enable row level security;

create policy "read own properties" on public.properties
  for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

create policy "insert own properties" on public.properties
  for insert to authenticated
  with check ((select auth.jwt()->>'sub') = user_id);

create policy "update own properties" on public.properties
  for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);