create or replace function public.jumo_is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select lower(coalesce(auth.jwt()->>'email','')) = 'guivenghtpromo@gmail.com' $$;

do $$
declare p record;
begin
  for p in select schemaname,tablename,policyname from pg_policies
    where schemaname='public' and tablename in ('categories','brands','products','product_variants','product_media','inventory_movements','store_settings','contact_messages','audit_logs')
  loop execute format('drop policy if exists %I on %I.%I',p.policyname,p.schemaname,p.tablename); end loop;
end $$;

create policy "Public can read active categories" on public.categories for select to anon,authenticated using (is_active or (select public.jumo_is_admin()));
create policy "Admins manage categories" on public.categories for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Public can read active brands" on public.brands for select to anon,authenticated using (is_active or (select public.jumo_is_admin()));
create policy "Admins manage brands" on public.brands for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Public can read published products" on public.products for select to anon,authenticated using (status='published' or (select public.jumo_is_admin()));
create policy "Admins manage products" on public.products for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Public can read variants of published products" on public.product_variants for select to anon,authenticated using (exists(select 1 from public.products p where p.id=product_id and p.status='published') or (select public.jumo_is_admin()));
create policy "Admins manage product variants" on public.product_variants for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Public can read media of published products" on public.product_media for select to anon,authenticated using (exists(select 1 from public.products p where p.id=product_id and p.status='published') or (select public.jumo_is_admin()));
create policy "Admins manage product media" on public.product_media for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admins manage inventory movements" on public.inventory_movements for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Public can read store settings" on public.store_settings for select to anon,authenticated using (true);
create policy "Admins manage store settings" on public.store_settings for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Visitors can send contact messages" on public.contact_messages for insert to anon,authenticated with check (status='new');
create policy "Admins manage contact messages" on public.contact_messages for all to authenticated using ((select public.jumo_is_admin())) with check ((select public.jumo_is_admin()));
create policy "Admins read audit logs" on public.audit_logs for select to authenticated using ((select public.jumo_is_admin()));
create policy "Admins create audit logs" on public.audit_logs for insert to authenticated with check ((select public.jumo_is_admin()));

create or replace function public.jumo_adjust_variant_stock(p_product_id text,p_variant_id text,p_delta integer,p_reason text,p_note text,p_actor_uid uuid,p_product_name text,p_sku text)
returns integer language plpgsql security invoker set search_path = ''
as $$
declare current_qty integer; next_qty integer;
begin
 if not public.jumo_is_admin() or p_actor_uid is distinct from auth.uid() then raise exception 'Accès administrateur refusé.'; end if;
 if p_delta=0 then raise exception 'Le changement de stock ne peut pas être nul.'; end if;
 select stock_quantity into current_qty from public.product_variants where id=p_variant_id and product_id=p_product_id for update;
 if current_qty is null then raise exception 'Variante introuvable.'; end if;
 next_qty:=current_qty+p_delta;
 if next_qty<0 then raise exception 'Stock insuffisant (% disponibles).',current_qty; end if;
 update public.product_variants set stock_quantity=next_qty,updated_at=now() where id=p_variant_id and product_id=p_product_id;
 insert into public.inventory_movements(id,product_id,variant_id,sku,product_name,delta,previous_qty,new_qty,reason,note,actor_uid)
 values('mov-'||gen_random_uuid()::text,p_product_id,p_variant_id,left(p_sku,64),left(p_product_name,140),p_delta,current_qty,next_qty,p_reason,left(p_note,300),p_actor_uid);
 update public.products set total_stock=(select coalesce(sum(stock_quantity),0) from public.product_variants where product_id=p_product_id and is_available),updated_at=now() where id=p_product_id;
 return next_qty;
end $$;
revoke all on function public.jumo_adjust_variant_stock(text,text,integer,text,text,uuid,text,text) from public,anon;
grant execute on function public.jumo_adjust_variant_stock(text,text,integer,text,text,uuid,text,text) to authenticated;
