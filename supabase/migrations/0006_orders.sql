-- ============================================================
-- LOJASLEO — Migration 0006: Pedidos (create_order + admin status update)
-- Não substitui nada existente. Adiciona o caminho seguro de criação
-- de pedido: preço, estoque e cupom são sempre revalidados aqui dentro,
-- nunca confiados a partir do carrinho do navegador.
-- ============================================================

-- p_items: jsonb array [{ "product_id": "...", "variant_id": "..."|null, "quantity": 2 }, ...]
-- p_address: jsonb { "recipient_name","street","number","complement","neighborhood","city","state","zip_code","label" }
-- Retorna o pedido criado (id, order_number, total).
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
  v_shipping numeric := 0; -- flat/free for now; extend when shipping calculation is added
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

  -- 1) address: insert a new one for this user (never someone else's)
  insert into addresses (
    user_id, label, recipient_name, street, number, complement,
    neighborhood, city, state, zip_code
  ) values (
    v_user_id,
    p_address->>'label',
    p_address->>'recipient_name',
    p_address->>'street',
    p_address->>'number',
    p_address->>'complement',
    p_address->>'neighborhood',
    p_address->>'city',
    p_address->>'state',
    p_address->>'zip_code'
  ) returning id into v_address_id;

  -- 2) create the order shell first (total updated at the end)
  insert into orders (user_id, status, address_id, payment_method)
  values (v_user_id, 'aguardando_pagamento', v_address_id, p_payment_method)
  returning id, order_number into v_order_id, v_order_number;

  -- 3) validate + insert each item using SERVER-SIDE price/stock, not the client's
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantidade inválida para um dos itens';
    end if;

    select * into v_product from products
    where id = (v_item->>'product_id')::uuid
    for update; -- lock the row so concurrent checkouts can't oversell stock

    if v_product.id is null then
      raise exception 'Produto não encontrado';
    end if;
    if v_product.status <> 'ativo' then
      raise exception 'Produto "%" não está mais disponível', v_product.name;
    end if;
    if v_product.stock < v_qty then
      raise exception 'Estoque insuficiente para "%"', v_product.name;
    end if;

    v_unit_price := v_product.price; -- authoritative price, ignores anything from the browser

    insert into order_items (order_id, product_id, variant_id, product_name, unit_price, quantity)
    values (
      v_order_id, v_product.id,
      nullif(v_item->>'variant_id', '')::uuid,
      v_product.name, v_unit_price, v_qty
    );

    update products set stock = stock - v_qty where id = v_product.id;

    insert into inventory (product_id, change, reason, reference_order_id, created_by)
    values (v_product.id, -v_qty, 'venda', v_order_id, v_user_id);

    v_subtotal := v_subtotal + (v_unit_price * v_qty);

    perform register_analytics_event('purchase', v_product.id, v_user_id, jsonb_build_object('order_id', v_order_id));
  end loop;

  -- 4) validate coupon server-side (never trust a discount value from the client)
  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    select * into v_coupon from coupons
    where code = upper(trim(p_coupon_code)) and active = true
      and (valid_until is null or valid_until > now())
      and valid_from <= now();

    if v_coupon.id is null then
      raise exception 'Cupom inválido ou expirado';
    end if;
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

  v_total := greatest(v_subtotal + v_shipping - v_discount, 0);

  update orders set
    subtotal = v_subtotal,
    shipping_cost = v_shipping,
    discount = v_discount,
    total = v_total,
    coupon_id = v_coupon.id
  where id = v_order_id;

  return query select v_order_id, v_order_number, v_total;
end;
$$;

revoke all on function create_order from public;
grant execute on function create_order to authenticated;

-- ============================================================
-- admin_update_order_status — the only path to change a status.
-- Logs every change to admin_logs.
-- ============================================================
create or replace function admin_update_order_status(
  p_order_id uuid,
  p_status order_status,
  p_tracking_code text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_status order_status;
begin
  if not is_admin() then
    raise exception 'Apenas administradores podem alterar o status de um pedido';
  end if;

  select status into v_old_status from orders where id = p_order_id;
  if v_old_status is null then
    raise exception 'Pedido não encontrado';
  end if;

  update orders set
    status = p_status,
    tracking_code = coalesce(p_tracking_code, tracking_code)
  where id = p_order_id;

  insert into admin_logs (admin_id, action, details)
  values (
    auth.uid(),
    'order_status_changed',
    jsonb_build_object('order_id', p_order_id, 'from', v_old_status, 'to', p_status, 'tracking_code', p_tracking_code)
  );
end;
$$;

revoke all on function admin_update_order_status from public;
grant execute on function admin_update_order_status to authenticated;

-- register 'checkout_started' from the client is still done via the
-- existing register_analytics_event() RPC from migration 0003 — no changes needed there.
