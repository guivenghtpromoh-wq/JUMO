alter table public.products
  add column if not exists product_type text not null default 'nutrition'
  check (product_type in ('nutrition','accessory','clothing','footwear','equipment'));

create index if not exists products_type_status_idx
  on public.products(product_type, status);

comment on column public.products.product_type is
  'Product family: sports nutrition, accessories, clothing, footwear or equipment.';
