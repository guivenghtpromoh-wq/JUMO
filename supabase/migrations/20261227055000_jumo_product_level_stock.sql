alter table public.inventory_movements alter column variant_id drop not null;
alter table public.inventory_movements drop constraint if exists inventory_movements_variant_id_fkey;
alter table public.inventory_movements add constraint inventory_movements_variant_id_fkey
  foreign key (variant_id) references public.product_variants(id) on delete set null;

create or replace function public.jumo_adjust_product_stock(
  p_product_id text, p_delta integer, p_reason text, p_note text, p_actor_uid uuid
) returns integer
language plpgsql security invoker set search_path = ''
as $$
declare current_qty integer; next_qty integer; product_label text;
begin
  if not public.jumo_is_admin() or p_actor_uid is distinct from auth.uid() then
    raise exception 'Accès administrateur refusé.';
  end if;
  if p_delta = 0 then raise exception 'Le changement de stock ne peut pas être nul.'; end if;
  if p_reason not in ('restock','manual_adjustment','return','damaged') then
    raise exception 'Motif de mouvement invalide.';
  end if;
  select total_stock, name into current_qty, product_label
  from public.products where id = p_product_id for update;
  if current_qty is null then raise exception 'Produit introuvable.'; end if;
  next_qty := current_qty + p_delta;
  if next_qty < 0 then raise exception 'Stock insuffisant (% disponibles).', current_qty; end if;
  update public.products set total_stock = next_qty, updated_at = now() where id = p_product_id;
  insert into public.inventory_movements(
    id, product_id, variant_id, sku, product_name, delta, previous_qty, new_qty, reason, note, actor_uid
  ) values (
    'mov-' || gen_random_uuid()::text, p_product_id, null, null, left(product_label,140),
    p_delta, current_qty, next_qty, p_reason, left(p_note,300), p_actor_uid
  );
  return next_qty;
end;
$$;
revoke all on function public.jumo_adjust_product_stock(text,integer,text,text,uuid) from public, anon;
grant execute on function public.jumo_adjust_product_stock(text,integer,text,text,uuid) to authenticated;
