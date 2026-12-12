-- RENT ENTRIES: one row per rent period a tenant owes (auto-created)
create table public.rent_entries (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt()->>'sub'),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  period_start date not null,
  period_end date not null,
  due_date date not null,
  amount numeric(12,2) not null check (amount > 0),
  notes text,
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  unique (tenant_id, period_start)
);

-- PAYMENTS: money received from a tenant
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt()->>'sub'),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null,
  payment_method text not null check (payment_method in ('cash', 'bank')),
  notes text,
  created_at timestamptz not null default now()
);

-- PAYMENT ALLOCATIONS: which rent entries a payment covered, and how much
create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.jwt()->>'sub'),
  payment_id uuid not null references public.payments(id) on delete restrict,
  rent_entry_id uuid not null references public.rent_entries(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (payment_id, rent_entry_id)
);

create index on public.rent_entries (user_id);
create index on public.rent_entries (tenant_id, period_start);
create index on public.rent_entries (user_id, due_date);
create index on public.payments (user_id);
create index on public.payments (tenant_id, paid_on);
create index on public.payment_allocations (user_id);
create index on public.payment_allocations (payment_id);
create index on public.payment_allocations (rent_entry_id);

-- VIEW: each rent entry with how much is paid, the balance, and status
create view public.rent_entry_balances
with (security_invoker = true) as
select
  e.*,
  coalesce(a.paid, 0)::numeric(12,2) as paid,
  (e.amount - coalesce(a.paid, 0))::numeric(12,2) as balance,
  case
    when e.amount - coalesce(a.paid, 0) <= 0 then 'paid'
    when coalesce(a.paid, 0) > 0 then 'partial'
    else 'unpaid'
  end as payment_status,
  (e.amount - coalesce(a.paid, 0) > 0 and e.due_date < current_date) as is_overdue
from public.rent_entries e
left join (
  select rent_entry_id, sum(amount) as paid
  from public.payment_allocations
  group by rent_entry_id
) a on a.rent_entry_id = e.id;

-- ROW LEVEL SECURITY
alter table public.rent_entries enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;

create policy "read own rent entries" on public.rent_entries
  for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

create policy "update own rent entries" on public.rent_entries
  for update to authenticated
  using ((select auth.jwt()->>'sub') = user_id)
  with check (
    (select auth.jwt()->>'sub') = user_id
    and exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.user_id = (select auth.jwt()->>'sub')
    )
  );

create policy "read own payments" on public.payments
  for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

create policy "read own payment allocations" on public.payment_allocations
  for select to authenticated
  using ((select auth.jwt()->>'sub') = user_id);

-- No insert/delete policies on purpose: rent entries are created by
-- generate_rent_entries() and payments only through record_payment().

-- FUNCTION 1: create any missing rent entries for the user's tenants
create or replace function public.generate_rent_entries()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user text := (select auth.jwt()->>'sub');
  v_count integer;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  with active_tenants as (
    select
      id, user_id, rent_amount, rent_period, start_date,
      least(
        current_date,
        coalesce(ended_on, current_date),
        coalesce(lease_end_date, current_date)
      ) as stop_date
    from public.tenants
    where user_id = v_user
      and start_date <= current_date
  ),
  periods as (
    select
      t.id as tenant_id,
      t.user_id,
      t.rent_amount,
      t.stop_date,
      case when t.rent_period = 'monthly'
        then (t.start_date + make_interval(months => n))::date
        else t.start_date + n
      end as period_start,
      case when t.rent_period = 'monthly'
        then (t.start_date + make_interval(months => n + 1))::date - 1
        else t.start_date + n
      end as period_end
    from active_tenants t
    cross join lateral generate_series(
      0,
      case when t.rent_period = 'monthly'
        then (
          extract(year from age(t.stop_date, t.start_date)) * 12
          + extract(month from age(t.stop_date, t.start_date))
        )::int
        else t.stop_date - t.start_date
      end
    ) as n
  )
  insert into public.rent_entries
    (user_id, tenant_id, period_start, period_end, due_date, amount)
  select user_id, tenant_id, period_start, period_end, period_start, rent_amount
  from periods
  where period_start <= stop_date
  on conflict (tenant_id, period_start) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- FUNCTION 2: record a payment and apply it to the oldest unpaid months first
create or replace function public.record_payment(
  p_tenant_id uuid,
  p_amount numeric,
  p_paid_on date,
  p_payment_method text,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user text := (select auth.jwt()->>'sub');
  v_payment_id uuid;
  v_outstanding numeric(12,2);
  v_remaining numeric(12,2);
  v_apply numeric(12,2);
  v_entry record;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;
  if p_payment_method not in ('cash', 'bank') then
    raise exception 'Payment method must be cash or bank';
  end if;

  -- lock the tenant row so two payments cannot over-allocate at once
  perform 1 from public.tenants
    where id = p_tenant_id and user_id = v_user
    for update;
  if not found then
    raise exception 'Tenant not found';
  end if;

  -- make sure all due months exist before checking the balance
  perform public.generate_rent_entries();

  select coalesce(sum(balance), 0) into v_outstanding
  from public.rent_entry_balances
  where tenant_id = p_tenant_id and user_id = v_user;

  if p_amount > v_outstanding then
    raise exception 'Payment of % exceeds the outstanding balance of %', p_amount, v_outstanding;
  end if;

  insert into public.payments (user_id, tenant_id, amount, paid_on, payment_method, notes)
  values (v_user, p_tenant_id, p_amount, p_paid_on, p_payment_method, p_notes)
  returning id into v_payment_id;

  v_remaining := p_amount;
  for v_entry in
    select id, balance
    from public.rent_entry_balances
    where tenant_id = p_tenant_id and user_id = v_user and balance > 0
    order by period_start
  loop
    exit when v_remaining <= 0;
    v_apply := least(v_remaining, v_entry.balance);
    insert into public.payment_allocations (user_id, payment_id, rent_entry_id, amount)
    values (v_user, v_payment_id, v_entry.id, v_apply);
    v_remaining := v_remaining - v_apply;
  end loop;

  return v_payment_id;
end;
$$;

-- Only signed-in users can call the functions
revoke all on function public.generate_rent_entries() from public, anon;
revoke all on function public.record_payment(uuid, numeric, date, text, text) from public, anon;
grant execute on function public.generate_rent_entries() to authenticated;
grant execute on function public.record_payment(uuid, numeric, date, text, text) to authenticated;