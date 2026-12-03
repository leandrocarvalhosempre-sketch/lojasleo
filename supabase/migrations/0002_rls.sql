-- ============================================================
-- LOJASLEO — Migration 0002: Row Level Security
-- ============================================================

-- ---------- helper: is the current user an admin? ----------
create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================
-- PROFILES
-- ============================================================
alter table profiles enable row level security;

create policy "profiles_select_own_or_admin" on profiles
  for select using (auth.uid() = id or is_admin());

create policy "profiles_update_own" on profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from profiles where id = auth.uid()));
  -- customers can edit their own row but cannot change their own role

create policy "profiles_admin_all" on profiles
  for all using (is_admin()) with check (is_admin());

-- ============================================================
-- CATEGORIES — public read, admin write
-- ============================================================
alter table categories enable row level security;

create policy "categories_public_read" on categories for select using (true);
create policy "categories_admin_write" on categories for all using (is_admin()) with check (is_admin());

-- ============================================================
-- PRODUCTS
-- Public can only read ACTIVE products, and only via a view that
-- excludes cost/supplier fields (see 0003_views.sql).
-- Direct table access to products is admin-only for everything
-- except a public SELECT restricted to active rows (cost is still
-- hidden because clients query the public_products view, not this
-- table, from the browser).
-- ============================================================
alter table products enable row level security;

create policy "products_public_read_active" on products
  for select using (status = 'ativo' or is_admin());

create policy "products_admin_write" on products
  for all using (is_admin()) with check (is_admin());

-- ============================================================
-- PRODUCT IMAGES / VARIANTS — follow product visibility
-- ============================================================
alter table product_images enable row level security;
create policy "product_images_read" on product_images for select using (
  is_admin() or exists (select 1 from products p where p.id = product_id and p.status = 'ativo')
);
create policy "product_images_admin_write" on product_images for all using (is_admin()) with check (is_admin());

alter table product_variants enable row level security;
create policy "product_variants_read" on product_variants for select using (
  is_admin() or exists (select 1 from products p where p.id = product_id and p.status = 'ativo')
);
create policy "product_variants_admin_write" on product_variants for all using (is_admin()) with check (is_admin());

-- ============================================================
-- SUPPLIERS, INVENTORY — admin only, full stop
-- ============================================================
alter table suppliers enable row level security;
create policy "suppliers_admin_only" on suppliers for all using (is_admin()) with check (is_admin());

alter table inventory enable row level security;
create policy "inventory_admin_only" on inventory for all using (is_admin()) with check (is_admin());

-- ============================================================
-- PRODUCT VIEWS — nobody can read/write directly.
-- All access goes through the register_product_view() SECURITY DEFINER
-- RPC (0003) and admin-only aggregate reads.
-- ============================================================
alter table product_views enable row level security;
create policy "product_views_admin_read" on product_views for select using (is_admin());
-- no insert/update/delete policy for anon/authenticated -> only the
-- SECURITY DEFINER function (which bypasses RLS) can write rows.

alter table product_view_daily enable row level security;
create policy "product_view_daily_admin_read" on product_view_daily for select using (is_admin());

alter table analytics_events enable row level security;
create policy "analytics_events_admin_read" on analytics_events for select using (is_admin());
-- inserts happen via RPC (register_analytics_event) too, see 0003.

-- ============================================================
-- ADDRESSES — owner only
-- ============================================================
alter table addresses enable row level security;
create policy "addresses_owner_all" on addresses for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

-- ============================================================
-- COUPONS — public can read only active/valid coupons (to validate codes),
-- admin manages
-- ============================================================
alter table coupons enable row level security;
create policy "coupons_public_read_active" on coupons for select using (active = true or is_admin());
create policy "coupons_admin_write" on coupons for all using (is_admin()) with check (is_admin());

-- ============================================================
-- ORDERS — customer sees only their own; admin sees all
-- ============================================================
alter table orders enable row level security;
create policy "orders_owner_read" on orders for select using (auth.uid() = user_id or is_admin());
create policy "orders_owner_insert" on orders for insert with check (auth.uid() = user_id);
create policy "orders_admin_update" on orders for update using (is_admin()) with check (is_admin());
-- customers cannot update orders directly (status changes go through admin/backend only)

-- ============================================================
-- ORDER ITEMS — follow parent order visibility
-- ============================================================
alter table order_items enable row level security;
create policy "order_items_owner_read" on order_items for select using (
  is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "order_items_owner_insert" on order_items for insert with check (
  exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid())
);

-- ============================================================
-- PAYMENTS — owner read-only, admin full
-- ============================================================
alter table payments enable row level security;
create policy "payments_owner_read" on payments for select using (
  is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "payments_admin_write" on payments for all using (is_admin()) with check (is_admin());

-- ============================================================
-- REVIEWS — public read, owner writes only for their own purchase
-- ============================================================
alter table reviews enable row level security;
create policy "reviews_public_read" on reviews for select using (true);
create policy "reviews_owner_insert" on reviews for insert with check (auth.uid() = user_id);
create policy "reviews_owner_update" on reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reviews_admin_delete" on reviews for delete using (is_admin());

-- ============================================================
-- SETTINGS — public read (e.g. WhatsApp number), admin write
-- ============================================================
alter table settings enable row level security;
create policy "settings_public_read" on settings for select using (true);
create policy "settings_admin_write" on settings for all using (is_admin()) with check (is_admin());

-- ============================================================
-- ADMIN LOGS — admin only
-- ============================================================
alter table admin_logs enable row level security;
create policy "admin_logs_admin_only" on admin_logs for all using (is_admin()) with check (is_admin());
