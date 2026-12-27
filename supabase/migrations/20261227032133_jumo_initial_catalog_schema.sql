create table if not exists public.categories (
  id text primary key, slug text not null unique, name text not null, name_en text,
  description text, image_url text, sort_order integer not null default 0,
  is_active boolean not null default true, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.brands (
  id text primary key, slug text not null unique, name text not null, description text,
  is_active boolean not null default true, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.products (
  id text primary key, slug text not null unique, name text not null, subtitle text,
  description text not null default '', category_id text references public.categories(id) on update cascade on delete restrict,
  brand_id text references public.brands(id) on update cascade on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  price_cents bigint not null default 0 check (price_cents >= 0),
  compare_at_cents bigint check (compare_at_cents is null or compare_at_cents >= 0),
  protein_grams_per_serving numeric(8,2) not null default 0 check (protein_grams_per_serving >= 0),
  serving_size_grams numeric(8,2) not null default 0 check (serving_size_grams >= 0),
  servings_count integer check (servings_count is null or servings_count >= 0),
  calories_per_serving numeric(8,2) check (calories_per_serving is null or calories_per_serving >= 0),
  carbs_grams_per_serving numeric(8,2) check (carbs_grams_per_serving is null or carbs_grams_per_serving >= 0),
  fat_grams_per_serving numeric(8,2) check (fat_grams_per_serving is null or fat_grams_per_serving >= 0),
  sugar_grams_per_serving numeric(8,2) check (sugar_grams_per_serving is null or sugar_grams_per_serving >= 0),
  bcaa_grams_per_serving numeric(8,2) check (bcaa_grams_per_serving is null or bcaa_grams_per_serving >= 0),
  ingredients text, allergens text, manufacturer_info text, usage_directions text, primary_image_url text,
  total_stock integer not null default 0 check (total_stock >= 0),
  is_featured boolean not null default false, is_best_seller boolean not null default false,
  is_new_arrival boolean not null default false, rating_avg numeric(3,2) not null default 0 check (rating_avg between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  formats text[] not null default '{}', flavors text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.product_variants (
  id text primary key, product_id text not null references public.products(id) on delete cascade,
  sku text not null unique, format_label text not null default '', flavor_label text not null default '',
  price_cents bigint not null default 0 check (price_cents >= 0),
  compare_at_cents bigint check (compare_at_cents is null or compare_at_cents >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 0 check (low_stock_threshold >= 0),
  batch_number text, expiry_date date, is_available boolean not null default true,
  updated_at timestamptz not null default now()
);
create table if not exists public.product_media (
  id text primary key, product_id text not null references public.products(id) on delete cascade,
  kind text not null check (kind in ('image','video')), url text not null, alt text,
  mime_type text, size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.inventory_movements (
  id text primary key, product_id text not null references public.products(id) on delete cascade,
  variant_id text not null references public.product_variants(id) on delete cascade,
  sku text, product_name text, delta integer not null,
  previous_qty integer not null check (previous_qty >= 0), new_qty integer not null check (new_qty >= 0),
  reason text not null check (reason in ('restock','manual_adjustment','order_reserved','order_cancelled','return','damaged')),
  note text, actor_uid uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.store_settings (
  id text primary key default 'store' check (id = 'store'), store_name text not null default 'JUMO',
  tagline text not null default '', announcement_text text not null default '', announcement_enabled boolean not null default false,
  currency text not null default 'HTG' check (currency = 'HTG'), default_language text not null default 'fr' check (default_language in ('fr','en')),
  support_email text not null default '', whatsapp_phone text not null default '50955362378',
  tax_rate_percent numeric(5,2) not null default 0 check (tax_rate_percent between 0 and 100),
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id, store_name, currency, default_language, whatsapp_phone)\nvalues ('store','JUMO','HTG','fr','50955362378')\non conflict (id) do nothing;\n\ncreate table if not exists public.contact_messages (
  id text primary key, name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new','replied','closed')), created_at timestamptz not null default now()
);
create table if not exists public.audit_logs (
  id text primary key, actor_uid uuid references auth.users(id) on delete set null, actor_email text,
  action text not null check (char_length(action) <= 80), target_type text, target_id text,
  details text check (details is null or char_length(details) <= 500), created_at timestamptz not null default now()
);
create index if not exists products_public_listing_idx on public.products(status, created_at desc);
create index if not exists products_category_idx on public.products(category_id, status);
create index if not exists product_variants_product_idx on public.product_variants(product_id);
create index if not exists product_media_product_sort_idx on public.product_media(product_id, sort_order);
create index if not exists inventory_movements_created_idx on public.inventory_movements(created_at desc);
create index if not exists contact_messages_created_idx on public.contact_messages(created_at desc);
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_media enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.store_settings enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_logs enable row level security;
grant select on public.categories, public.brands, public.products, public.product_variants, public.product_media, public.store_settings to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, insert, update, delete on public.categories, public.brands, public.products, public.product_variants, public.product_media, public.inventory_movements, public.store_settings, public.contact_messages, public.audit_logs to authenticated;
create policy "Public can read active categories" on public.categories for select to anon, authenticated using (is_active or (select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage categories" on public.categories for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Public can read active brands" on public.brands for select to anon, authenticated using (is_active or (select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage brands" on public.brands for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Public can read published products" on public.products for select to anon, authenticated using (status = 'published' or (select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage products" on public.products for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Public can read variants of published products" on public.product_variants for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published') or (select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage product variants" on public.product_variants for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Public can read media of published products" on public.product_media for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published') or (select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage product media" on public.product_media for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins manage inventory movements" on public.inventory_movements for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Public can read store settings" on public.store_settings for select to anon, authenticated using (true);
create policy "Admins manage store settings" on public.store_settings for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Visitors can send contact messages" on public.contact_messages for insert to anon, authenticated with check (status = 'new');
create policy "Admins manage contact messages" on public.contact_messages for all to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins read audit logs" on public.audit_logs for select to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy "Admins create audit logs" on public.audit_logs for insert to authenticated with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
