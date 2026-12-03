-- ============================================================
-- LOJASLEO — Migration 0003: Public view + secure RPC functions
-- ============================================================

-- ---------- Public-safe product view ----------
-- Excludes cost, supplier_id, supplier_url — the browser should
-- query THIS view for storefront pages, never the raw `products` table.
create view public_products as
select
  id, name, slug, sku, description, short_description,
  category_id, brand, price, compare_at_price, stock,
  weight_kg, width_cm, height_cm, length_cm, status,
  shipping_days, is_demo, total_views, created_at, updated_at
from products
where status = 'ativo';

-- ============================================================
-- register_product_view(product_id, visitor_id)
-- SECURITY DEFINER: bypasses RLS so it can insert into product_views
-- and update products.total_views, while remaining the ONLY write path.
-- De-dupes: same visitor + same product within the configured window
-- (default 30 minutes) does not create a new row or increment the count.
-- ============================================================
create or replace function register_product_view(
  p_product_id uuid,
  p_visitor_id uuid,
  p_ip_hash text default null,
  p_user_agent text default null,
  p_dedupe_minutes integer default 30
)
returns table (counted boolean, total_views bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_exists boolean;
  v_user_id uuid := auth.uid();
  v_total bigint;
begin
  -- confirm the product exists and is active (or requester is admin)
  if not exists (
    select 1 from products
    where id = p_product_id and (status = 'ativo' or is_admin())
  ) then
    raise exception 'Produto não encontrado ou indisponível';
  end if;

  select exists (
    select 1 from product_views
    where product_id = p_product_id
      and visitor_id = p_visitor_id
      and viewed_at > now() - make_interval(mins => p_dedupe_minutes)
  ) into v_recent_exists;

  if v_recent_exists then
    select total_views into v_total from products where id = p_product_id;
    return query select false, v_total;
    return;
  end if;

  insert into product_views (product_id, visitor_id, user_id, ip_hash, user_agent)
  values (p_product_id, p_visitor_id, v_user_id, p_ip_hash, p_user_agent);

  update products set total_views = total_views + 1
  where id = p_product_id
  returning total_views into v_total;

  insert into product_view_daily (product_id, day, views)
  values (p_product_id, current_date, 1)
  on conflict (product_id, day) do update set views = product_view_daily.views + 1;

  return query select true, v_total;
end;
$$;

-- Only allow authenticated + anonymous (via anon key) callers to execute,
-- never grant broad table privileges alongside it.
revoke all on function register_product_view from public;
grant execute on function register_product_view to anon, authenticated;

-- ============================================================
-- register_analytics_event(event_type, product_id, visitor_id, metadata)
-- SECURITY DEFINER write path for the add-to-cart / checkout / purchase funnel.
-- ============================================================
create or replace function register_analytics_event(
  p_event_type text,
  p_product_id uuid,
  p_visitor_id uuid,
  p_metadata jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event_type not in ('add_to_cart', 'checkout_started', 'purchase') then
    raise exception 'event_type inválido';
  end if;

  insert into analytics_events (event_type, product_id, visitor_id, user_id, metadata)
  values (p_event_type, p_product_id, p_visitor_id, auth.uid(), p_metadata);
end;
$$;

revoke all on function register_analytics_event from public;
grant execute on function register_analytics_event to anon, authenticated;

-- ============================================================
-- admin_product_ranking() — Produto | Views | Carrinhos | Vendas | Conversão
-- ============================================================
create or replace function admin_product_ranking()
returns table (
  product_id uuid,
  name text,
  views bigint,
  carts bigint,
  sales bigint,
  conversion numeric
)
language sql
security definer
set search_path = public
as $$
  select
    p.id,
    p.name,
    p.total_views,
    coalesce(c.carts, 0),
    coalesce(s.sales, 0),
    case when p.total_views > 0
      then round((coalesce(s.sales, 0)::numeric / p.total_views) * 100, 2)
      else 0
    end as conversion
  from products p
  left join (
    select product_id, count(*) as carts from analytics_events
    where event_type = 'add_to_cart' group by product_id
  ) c on c.product_id = p.id
  left join (
    select oi.product_id, count(distinct oi.order_id) as sales
    from order_items oi
    join orders o on o.id = oi.order_id
    where o.status not in ('cancelado', 'aguardando_pagamento')
    group by oi.product_id
  ) s on s.product_id = p.id
  where is_admin()
  order by p.total_views desc;
$$;

revoke all on function admin_product_ranking from public;
grant execute on function admin_product_ranking to authenticated;
