-- 001_initial_schema.sql — Alam Al-Crystal (عالم الكريستال)
-- Tables, Arabic-normalized trigram search, indexes, invoice sequence, RLS, storage bucket.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Admins: a user is an admin when their auth.users id is listed here.
--   insert into public.admin_users (user_id) select id from auth.users where email = 'you@example.com';
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Search normalization — keep in sync with src/lib/search.ts
-- ---------------------------------------------------------------------------
create or replace function public.normalize_search_text(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select trim(regexp_replace(
    regexp_replace(
      translate(
        regexp_replace(lower(coalesce(input, '')), '[\u064B-\u065F\u0670\u0640]', '', 'g'),
        'أإآٱةى', 'ااااهي'
      ),
      '[^[:alnum:][:space:]-]', ' ', 'g'
    ),
    '\s+', ' ', 'g'
  ));
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text,
  slug text not null unique,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  sku text unique,
  name_ar text not null,
  name_en text,
  slug text not null unique,
  subtitle_ar text,
  subtitle_en text,
  description_ar text,
  description_en text,
  base_price_usd numeric(12, 2) not null check (base_price_usd >= 0),
  compare_at_price_usd numeric(12, 2) check (compare_at_price_usd is null or compare_at_price_usd >= 0),
  images text[] not null default '{}',
  colors jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  search_text text not null default '',
  in_stock boolean not null default true,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.crystal_invoice_seq start with 1001 increment by 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  invoice_code text not null unique default ('CRY-' || nextval('public.crystal_invoice_seq')),
  edit_token uuid not null default gen_random_uuid(),
  customer_name text not null,
  governorate text not null,
  address text not null,
  notes text,
  items jsonb not null,
  display_currency text not null default 'USD' check (display_currency in ('USD', 'SYP')),
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  exchange_rate_snapshot numeric(14, 2) not null,
  total_usd numeric(12, 2) not null,
  total_syp numeric(16, 0) not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Set only by update_pending_order (customer edits); merchant status changes don't touch it.
alter table public.orders add column if not exists customer_edited_at timestamptz;

create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name_ar text not null default 'عالم الكريستال',
  store_name_en text default 'Alam Al-Crystal',
  announcement_ar text not null default 'توصيل آمن لجميع المحافظات السورية',
  announcement_en text default 'Safe delivery across all Syrian governorates',
  hero_badge_ar text not null default 'تشكيلة الضيافة والكريستال',
  hero_badge_en text,
  hero_title_ar text not null default 'فخامة الكريستال تجمّل مائدتك',
  hero_title_en text,
  logo_url text,
  hero_image_url text,
  whatsapp_number text not null default '963900000000',
  usd_to_syp_rate numeric(14, 2) not null default 13000 check (usd_to_syp_rate > 0),
  default_currency text not null default 'USD' check (default_currency in ('USD', 'SYP')),
  instagram_url text,
  facebook_url text,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.products_search_text()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.search_text := public.normalize_search_text(concat_ws(' ',
    new.name_ar, new.name_en, new.subtitle_ar, new.subtitle_en, new.sku));
  return new;
end;
$$;

drop trigger if exists products_search_text on public.products;
create trigger products_search_text before insert or update of name_ar, name_en, subtitle_ar, subtitle_en, sku
  on public.products for each row execute function public.products_search_text();

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.store_settings;
create trigger settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists products_search_trgm on public.products using gin (search_text extensions.gin_trgm_ops);
create index if not exists products_cat_active_sort on public.products (category_id, is_active, sort_order);
create index if not exists products_active_created on public.products (is_active, created_at desc);
create index if not exists products_active_price on public.products (is_active, base_price_usd);
create index if not exists orders_status_created on public.orders (status, created_at desc);
create index if not exists orders_customer_trgm on public.orders using gin (customer_name extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Row Level Security
--   Public: SELECT active catalog + settings. Orders: no direct access (RPC only).
--   Admins: full access.
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.store_settings enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "public read active categories" on public.categories;
create policy "public read active categories" on public.categories for select using (is_active or public.is_admin());
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products for select using (is_active or public.is_admin());
drop policy if exists "admin write products" on public.products;
create policy "admin write products" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read settings" on public.store_settings;
create policy "public read settings" on public.store_settings for select using (true);
drop policy if exists "admin write settings" on public.store_settings;
create policy "admin write settings" on public.store_settings for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all orders" on public.orders;
create policy "admin all orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read admins" on public.admin_users;
create policy "admin read admins" on public.admin_users for select using (user_id = auth.uid() or public.is_admin());

-- Table privileges. New Supabase projects do not auto-grant these to the API roles;
-- RLS above still decides which rows each role can see or change.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.products, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant update on public.store_settings to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select on public.admin_users to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Storage bucket `store-media` (public read, admin write)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-media', 'store-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "public read store-media" on storage.objects;
create policy "public read store-media" on storage.objects for select using (bucket_id = 'store-media');
drop policy if exists "admin insert store-media" on storage.objects;
create policy "admin insert store-media" on storage.objects for insert with check (bucket_id = 'store-media' and public.is_admin());
drop policy if exists "admin update store-media" on storage.objects;
create policy "admin update store-media" on storage.objects for update using (bucket_id = 'store-media' and public.is_admin());
drop policy if exists "admin delete store-media" on storage.objects;
create policy "admin delete store-media" on storage.objects for delete using (bucket_id = 'store-media' and public.is_admin());
