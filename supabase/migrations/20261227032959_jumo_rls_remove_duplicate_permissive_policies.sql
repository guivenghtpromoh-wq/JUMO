do $$
declare p record;
begin
 for p in select schemaname,tablename,policyname from pg_policies
  where schemaname='public' and tablename in ('categories','brands','products','product_variants','product_media','store_settings','contact_messages')
 loop execute format('drop policy if exists %I on %I.%I',p.policyname,p.schemaname,p.tablename); end loop;
end $$;
create policy "Public and admin read categories" on public.categories for select to anon,authenticated using (is_active or (select public.jumo_is_admin()));
create policy "Admin insert categories" on public.categories for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update categories" on public.categories for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete categories" on public.categories for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Public and admin read brands" on public.brands for select to anon,authenticated using (is_active or (select public.jumo_is_admin()));
create policy "Admin insert brands" on public.brands for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update brands" on public.brands for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete brands" on public.brands for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Public and admin read products" on public.products for select to anon,authenticated using (status='published' or (select public.jumo_is_admin()));
create policy "Admin insert products" on public.products for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update products" on public.products for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete products" on public.products for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Public and admin read variants" on public.product_variants for select to anon,authenticated using (exists(select 1 from public.products p where p.id=product_id and p.status='published') or (select public.jumo_is_admin()));
create policy "Admin insert variants" on public.product_variants for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update variants" on public.product_variants for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete variants" on public.product_variants for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Public and admin read product media" on public.product_media for select to anon,authenticated using (exists(select 1 from public.products p where p.id=product_id and p.status='published') or (select public.jumo_is_admin()));
create policy "Admin insert product media" on public.product_media for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update product media" on public.product_media for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete product media" on public.product_media for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Public read store settings" on public.store_settings for select to anon,authenticated using (true);
create policy "Admin insert store settings" on public.store_settings for insert to authenticated with check ((select public.jumo_is_admin()));
create policy "Admin update store settings" on public.store_settings for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete store settings" on public.store_settings for delete to authenticated using ((select public.jumo_is_admin()));
create policy "Visitors and admin insert contact messages" on public.contact_messages for insert to anon,authenticated with check (status='new');
create policy "Admin read contact messages" on public.contact_messages for select to authenticated using ((select public.jumo_is_admin()));
create policy "Admin update contact messages" on public.contact_messages for update to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admin delete contact messages" on public.contact_messages for delete to authenticated using ((select public.jumo_is_admin()));
