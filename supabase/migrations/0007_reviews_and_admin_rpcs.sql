-- ============================================================
-- LOJASLEO — Migration 0007: Reviews reais (compra verificada) + moderação
-- + agregação de clientes para o admin.
-- Substitui APENAS a policy de insert de reviews criada em 0002
-- (fica mais restritiva); não mexe em mais nada.
-- ============================================================

alter table reviews add column if not exists status text not null default 'publicada'
  check (status in ('publicada', 'oculta'));

drop policy if exists "reviews_owner_insert" on reviews;

-- Só permite avaliar um produto se existir um order_item desse produto,
-- em um pedido do próprio usuário, com status que indica compra concluída.
create policy "reviews_owner_insert_verified_purchase" on reviews
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1
      from order_items oi
      join orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = auth.uid()
        and o.status in ('entregue', 'enviado', 'pagamento_aprovado')
        and (reviews.order_item_id is null or reviews.order_item_id = oi.id)
    )
  );

drop policy if exists "reviews_public_read" on reviews;
create policy "reviews_public_read" on reviews for select using (status = 'publicada' or is_admin());

create policy "reviews_admin_moderate" on reviews for update using (is_admin()) with check (is_admin());

-- ============================================================
-- admin_customer_summary() — nome, email, telefone, nº de pedidos, total
-- gasto. Usado em /admin/clientes.
-- ============================================================
create or replace function admin_customer_summary()
returns table (
  user_id uuid,
  full_name text,
  email text,
  phone text,
  created_at timestamptz,
  order_count bigint,
  total_spent numeric
)
language sql
security definer
set search_path = public
as $$
  select
    p.id,
    p.full_name,
    u.email,
    p.phone,
    p.created_at,
    coalesce(o.order_count, 0),
    coalesce(o.total_spent, 0)
  from profiles p
  join auth.users u on u.id = p.id
  left join (
    select user_id, count(*) as order_count, sum(total) as total_spent
    from orders
    where status <> 'cancelado'
    group by user_id
  ) o on o.user_id = p.id
  where p.role = 'customer' and is_admin()
  order by p.created_at desc;
$$;

revoke all on function admin_customer_summary from public;
grant execute on function admin_customer_summary to authenticated;

-- ============================================================
-- admin_views_summary(p_days) — dados reais para /admin/visualizacoes
-- ============================================================
create or replace function admin_views_summary(p_days integer default 30)
returns table (day date, views integer)
language sql
security definer
set search_path = public
as $$
  select day, sum(views)::integer
  from product_view_daily
  where day >= current_date - p_days and is_admin()
  group by day
  order by day;
$$;

revoke all on function admin_views_summary from public;
grant execute on function admin_views_summary to authenticated;
