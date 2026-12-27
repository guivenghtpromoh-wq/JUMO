revoke truncate, references, trigger on all tables in schema public from authenticated;

create or replace function public.jumo_adjust_variant_stock(
  p_product_id text,
  p_variant_id text,
  p_delta integer,
  p_reason text,
  p_note text,
  p_actor_uid uuid,
  p_product_name text,
  p_sku text
) returns integer
language plpgsql
set search_path = ''
as $function$
declare
  current_qty integer;
  next_qty integer;
begin
  if not public.jumo_is_admin() or p_actor_uid is distinct from auth.uid() then
    raise exception 'Accès administrateur refusé.';
  end if;
  if p_delta = 0 then
    raise exception 'Le changement de stock ne peut pas être nul.';
  end if;
  if p_reason not in ('restock','manual_adjustment','return','damaged') then
    raise exception 'Motif de mouvement invalide.';
  end if;
  select stock_quantity into current_qty
  from public.product_variants
  where id = p_variant_id and product_id = p_product_id
  for update;
  if current_qty is null then
    raise exception 'Variante introuvable.';
  end if;
  next_qty := current_qty + p_delta;
  if next_qty < 0 then
    raise exception 'Stock insuffisant (% disponibles).', current_qty;
  end if;
  update public.product_variants
  set stock_quantity = next_qty, updated_at = now()
  where id = p_variant_id and product_id = p_product_id;
  insert into public.inventory_movements(
    id, product_id, variant_id, sku, product_name, delta,
    previous_qty, new_qty, reason, note, actor_uid
  ) values (
    'mov-' || gen_random_uuid()::text, p_product_id, p_variant_id,
    left(p_sku,64), left(p_product_name,140), p_delta,
    current_qty, next_qty, p_reason, left(p_note,300), p_actor_uid
  );
  update public.products
  set total_stock = (
    select coalesce(sum(stock_quantity),0)
    from public.product_variants
    where product_id = p_product_id and is_available
  ), updated_at = now()
  where id = p_product_id;
  return next_qty;
end;
$function$;
