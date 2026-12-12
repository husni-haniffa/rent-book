alter table public.tenants
  add column lease_end_date date;

alter table public.tenants
  add constraint tenants_lease_end_after_start
  check (lease_end_date is null or lease_end_date >= start_date);