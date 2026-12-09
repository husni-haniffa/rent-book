create policy "delete own properties" on public.properties
  for delete to authenticated
  using ((select auth.jwt()->>'sub') = user_id);
