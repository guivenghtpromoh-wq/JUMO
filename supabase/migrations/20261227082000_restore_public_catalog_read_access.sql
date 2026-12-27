-- Restore read-only Data API access for the public storefront.
-- Row-level security policies continue to restrict visible rows:
-- products: published only; categories and brands: active only.
-- No INSERT, UPDATE, or DELETE privileges are granted here.

grant select on table public.products, public.categories, public.brands
to anon, authenticated;
