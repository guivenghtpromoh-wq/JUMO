-- Restrict anonymous table privileges to the public storefront's actual needs.
revoke all privileges on all tables in schema public from anon;

grant select on table
  public.products,
  public.categories,
  public.brands,
  public.product_variants,
  public.product_media,
  public.store_settings
to anon;

grant insert on table public.contact_messages to anon;
