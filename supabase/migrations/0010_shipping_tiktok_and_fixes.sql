-- ============================================================
-- LOJASLEO — Migration 0010: Frete configurável, TikTok e correções
-- 1) Corrige ambiguidade de nomes (RETURNS TABLE x colunas) em
--    register_product_view() e create_order() usando
--    #variable_conflict use_column.
-- 2) create_order() passa a ler o frete das configurações:
--      shipping_flat_rate      -> frete fixo (R$)
--      free_shipping_threshold -> frete grátis a partir de (0 = desativado)
-- Tudo continua calculado 100% no servidor.
-- ============================================================
insert into settings (key, value) values
  ('shipping_flat_rate', '0'),
  ('store_social_tiktok', '""')
on conflict (key) do nothing;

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
#variable_conflict use_column
declare
  v_recent_exists boolean;
  v_user_id uuid := auth.uid();
  v_total bigint;
begin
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
    select products.total_views into v_total from products where id = p_product_id;
    return query select false, v_total;
    return;
  end if;

  insert into product_views (product_id, visitor_id, user_id, ip_hash, user_agent)
  values (p_product_id, p_visitor_id, v_user_id, p_ip_hash, p_user_agent);

  update products set total_views = products.total_views + 1
  where id = p_product_id
  returning products.total_views into v_total;

  insert into product_view_daily (product_id, day, views)
  values (p_product_id, current_date, 1)
  on conflict (product_id, day) do update set views = product_view_daily.views + 1;

  return query select true, v_total;
end;
$$;

revoke all on function register_product_view from public;
grant execute on function register_product_view to anon, authenticated;

create or replace function create_order(
  p_items jsonb,
  p_address jsonb,
  p_coupon_code text default null,
  p_payment_method text default 'pix'
)
returns table (order_id uuid, order_number text, total numeric)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_address_id uuid;
  v_order_id uuid;
  v_item jsonb;
  v_product products%rowtype;
  v_unit_price numeric;
  v_qty integer;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_shipping numeric := 0;
  v_flat numeric;
  v_threshold numeric;
  v_total numeric;
  v_coupon coupons%rowtype;
  v_order_number text;
begin
  if v_user_id is null then
    raise exception 'É necessário estar autenticado para finalizar o pedido';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'O carrinho está vazio';
  end if;

  insert into addresses (user_id, label, recipient_name, street, number, complement, neighborhood, city, state, zip_code)
  values (
    v_user_id, p_address->>'label', p_address->>'recipient_name', p_address->>'street',
    p_address->>'number', p_address->>'complement', p_address->>'neighborhood',
    p_address->>'city', p_address->>'state', p_address->>'zip_code'
  ) returning id into v_address_id;

  insert into orders (user_id, status, address_id, payment_method)
  values (v_user_id, 'aguardando_pagamento', v_address_id, p_payment_method)
  returning orders.id, orders.order_number into v_order_id, v_order_number;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantidade inválida para um dos itens';
    end if;

    select * into v_product from products
    where id = (v_item->>'product_id')::uuid
    for update;

    if v_product.id is null then raise exception 'Produto não encontrado'; end if;
    if v_product.status <> 'ativo' then
      raise exception 'Produto "%" não está mais disponível', v_product.name;
    end if;
    if v_product.stock < v_qty then
      raise exception 'Estoque insuficiente para "%"', v_product.name;
    end if;

    v_unit_price := v_product.price;

    insert into order_items (order_id, product_id, variant_id, product_name, unit_price, quantity)
    values (v_order_id, v_product.id, nullif(v_item->>'variant_id', '')::uuid, v_product.name, v_unit_price, v_qty);

    update products set stock = stock - v_qty where id = v_product.id;

    insert into inventory (product_id, change, reason, reference_order_id, created_by)
    values (v_product.id, -v_qty, 'venda', v_order_id, v_user_id);

    v_subtotal := v_subtotal + (v_unit_price * v_qty);

    perform register_analytics_event('purchase', v_product.id, v_user_id, jsonb_build_object('order_id', v_order_id));
  end loop;

  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    select * into v_coupon from coupons
    where code = upper(trim(p_coupon_code)) and active = true
      and (valid_until is null or valid_until > now())
      and valid_from <= now();

    if v_coupon.id is null then raise exception 'Cupom inválido ou expirado'; end if;
    if v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses then
      raise exception 'Cupom atingiu o limite de uso';
    end if;
    if v_subtotal < coalesce(v_coupon.min_order_value, 0) then
      raise exception 'Pedido não atinge o valor mínimo para este cupom';
    end if;

    v_discount := case v_coupon.discount_type
      when 'percent' then round(v_subtotal * (v_coupon.discount_value / 100), 2)
      else v_coupon.discount_value
    end;
    v_discount := least(v_discount, v_subtotal);
    update coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;

  select coalesce((value #>> '{}')::numeric, 0) into v_flat from settings where key = 'shipping_flat_rate';
  select coalesce((value #>> '{}')::numeric, 0) into v_threshold from settings where key = 'free_shipping_threshold';
  v_flat := coalesce(v_flat, 0);
  v_threshold := coalesce(v_threshold, 0);
  v_shipping := case when v_threshold > 0 and v_subtotal >= v_threshold then 0 else v_flat end;

  v_total := greatest(v_subtotal + v_shipping - v_discount, 0);

  update orders set
    subtotal = v_subtotal, shipping_cost = v_shipping,
    discount = v_discount, total = v_total, coupon_id = v_coupon.id
  where id = v_order_id;

  return query select v_order_id, v_order_number, v_total;
end;
$$;

revoke all on function create_order from public;
grant execute on function create_order to authenticated;
