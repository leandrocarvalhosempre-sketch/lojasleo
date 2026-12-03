-- ============================================================
-- LOJASLEO — Migration 0001: Core schema
-- ============================================================
create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type user_role as enum ('admin', 'customer');
create type order_status as enum (
  'aguardando_pagamento', 'pagamento_aprovado', 'preparando',
  'enviado', 'entregue', 'cancelado'
);
create type product_status as enum ('ativo', 'inativo', 'rascunho');

-- ---------- PROFILES ----------
-- Extends auth.users. Created automatically by trigger on signup.
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- CATEGORIES ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  parent_id uuid references categories(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- SUPPLIERS (admin-only, never exposed to customers) ----------
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text,
  website text,
  notes text,
  avg_lead_time_days integer,
  avg_shipping_cost numeric(10,2),
  status text not null default 'ativo',
  created_at timestamptz not null default now()
);

-- ---------- PRODUCTS ----------
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text unique,
  description text,
  short_description text,
  category_id uuid references categories(id) on delete set null,
  brand text,
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0),
  cost numeric(10,2) not null default 0 check (cost >= 0), -- admin-only, never exposed via public view
  stock integer not null default 0 check (stock >= 0),
  weight_kg numeric(10,3),
  width_cm numeric(10,2),
  height_cm numeric(10,2),
  length_cm numeric(10,2),
  status product_status not null default 'rascunho',
  supplier_id uuid references suppliers(id) on delete set null, -- admin-only
  supplier_url text, -- admin-only, internal reference link
  shipping_days integer,
  is_demo boolean not null default false, -- flags seeded/demo products
  total_views bigint not null default 0, -- denormalized aggregate, written only by RPC
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_products_category on products(category_id);
create index idx_products_status on products(status);
create index idx_products_slug on products(slug);

-- ---------- PRODUCT IMAGES ----------
create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null,
  alt text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index idx_product_images_product on product_images(product_id);

-- ---------- PRODUCT VARIANTS ----------
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null, -- e.g. "Cor", "Tamanho"
  value text not null, -- e.g. "Azul", "M"
  price_delta numeric(10,2) not null default 0,
  stock integer not null default 0 check (stock >= 0),
  sku text,
  created_at timestamptz not null default now()
);
create index idx_product_variants_product on product_variants(product_id);

-- ---------- INVENTORY LOG (admin-only audit trail) ----------
create table inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  change integer not null, -- positive = restock, negative = deduction
  reason text not null, -- 'venda', 'ajuste', 'reposicao', etc.
  reference_order_id uuid,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- PRODUCT VIEWS (raw event log) ----------
-- One row per de-duplicated view. Written ONLY via the register_product_view() RPC below.
create table product_views (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  visitor_id uuid not null, -- anonymous client-generated id (cookie), not personal data
  user_id uuid references profiles(id) on delete set null,
  ip_hash text, -- sha-256 hash of ip, never raw ip
  user_agent text,
  viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_product_views_product_time on product_views(product_id, viewed_at desc);
create index idx_product_views_dedupe on product_views(product_id, visitor_id, viewed_at desc);

-- ---------- PRODUCT VIEW DAILY (aggregated, for fast charts) ----------
create table product_view_daily (
  product_id uuid not null references products(id) on delete cascade,
  day date not null,
  views integer not null default 0,
  primary key (product_id, day)
);

-- ---------- ANALYTICS EVENTS (cart/checkout funnel) ----------
create table analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('add_to_cart', 'checkout_started', 'purchase')),
  product_id uuid references products(id) on delete set null,
  visitor_id uuid not null,
  user_id uuid references profiles(id) on delete set null,
  metadata jsonb,
  created_at timestamptz not null default now()
);
create index idx_analytics_events_type_time on analytics_events(event_type, created_at desc);

-- ---------- CUSTOMERS / ADDRESSES ----------
-- Note: base identity lives in profiles; this holds commerce-specific data.
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  label text,
  recipient_name text not null,
  street text not null,
  number text,
  complement text,
  neighborhood text,
  city text not null,
  state text not null,
  zip_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_addresses_user on addresses(user_id);

-- ---------- COUPONS ----------
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value >= 0),
  min_order_value numeric(10,2) default 0,
  max_uses integer,
  used_count integer not null default 0,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  active boolean not null default true
);

-- ---------- ORDERS ----------
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('NVX-' || to_char(now(), 'YYMMDD') || '-' || lpad(floor(random()*100000)::text, 5, '0')),
  user_id uuid not null references profiles(id),
  status order_status not null default 'aguardando_pagamento',
  subtotal numeric(10,2) not null default 0,
  shipping_cost numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  coupon_id uuid references coupons(id),
  address_id uuid references addresses(id),
  payment_method text,
  tracking_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_orders_user on orders(user_id);

-- ---------- ORDER ITEMS ----------
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  variant_id uuid references product_variants(id),
  product_name text not null, -- snapshot at purchase time
  unit_price numeric(10,2) not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

-- ---------- PAYMENTS ----------
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  method text not null, -- 'pix' | 'cartao' | 'boleto'
  provider text, -- populated once a gateway is connected
  provider_reference text,
  status text not null default 'pendente',
  amount numeric(10,2) not null,
  created_at timestamptz not null default now()
);

-- ---------- REVIEWS ----------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  order_item_id uuid references order_items(id), -- only allow reviews tied to a real purchase
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

-- ---------- SETTINGS (site-wide config, e.g. WhatsApp number) ----------
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- ADMIN LOGS ----------
create table admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references profiles(id),
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ---------- updated_at trigger helper ----------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();
create trigger trg_products_updated_at before update on products
  for each row execute function set_updated_at();
create trigger trg_orders_updated_at before update on orders
  for each row execute function set_updated_at();

-- ---------- auto-create profile on signup ----------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name)
  values (new.id, 'customer', new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
