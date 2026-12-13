create or replace view public.rent_entry_balances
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

grant select on public.rent_entry_balances to authenticated;

notify pgrst, 'reload schema';
