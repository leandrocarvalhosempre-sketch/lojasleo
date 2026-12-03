-- ============================================================
-- LOJASLEO — Migration 0009: Imagem principal na view pública
-- Corrige uma lacuna: as listagens (home, loja, categoria, busca)
-- usavam public_products, que não trazia nenhuma imagem — os cards
-- apareciam sempre sem foto. Recriamos a view (CREATE OR REPLACE,
-- não apaga nada) adicionando `image_url`, a imagem de menor
-- `position` de cada produto.
-- ============================================================
create or replace view public_products as
select
  p.id, p.name, p.slug, p.sku, p.description, p.short_description,
  p.category_id, p.brand, p.price, p.compare_at_price, p.stock,
  p.weight_kg, p.width_cm, p.height_cm, p.length_cm, p.status,
  p.shipping_days, p.is_demo, p.total_views, p.created_at, p.updated_at,
  (
    select pi.url from product_images pi
    where pi.product_id = p.id
    order by pi.position asc
    limit 1
  ) as image_url
from products p
where p.status = 'ativo';
