create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt()->>'sub'),
  property_id uuid not null references public.properties(id) on delete restrict,
  name text not null,
  phone text,
  rent_amount numeric(12,2) not null check (rent_amount > 0),
  rent_period text not null default 'monthly' check (rent_period in ('monthly', 'daily')),
  security_deposit numeric(12,2) check (security_deposit is null or security_deposit >= 0),
  start_date date not null,
  ended_on date,
  notes text,
  created_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= start_date)
);

create index on public.tenants (user_id);
create index on public.tenants (property_id);

-- only one active tenant per property
create unique index one_active_tenant_per_property
  on public.tenants (property_id)
  where ended_on is null;

alter table public.tenants enable row level security;

create policy "read own tenants" on public.tenants
  for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

create policy "insert own tenants" on public.tenants
  for insert to authenticated
  with check (
    (select auth.jwt()->>'sub') = user_id
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.user_id = (select auth.jwt()->>'sub')
    )
  );

create policy "update own tenants" on public.tenants
  for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check ((select auth.jwt()->>'sub') = user_id);