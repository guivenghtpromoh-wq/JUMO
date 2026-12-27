-- Retire the legacy product-level stock RPC. Variant stock is now the
-- authoritative source and is adjusted only through jumo_adjust_variant_stock.
revoke execute on function public.jumo_adjust_product_stock(text, integer, text, text, uuid)
from public, anon, authenticated;
