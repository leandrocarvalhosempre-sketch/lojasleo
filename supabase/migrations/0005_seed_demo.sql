-- ============================================================
-- LOJASLEO — Migration 0005: Demo seed data
-- All rows are flagged is_demo = true and clearly labeled.
-- Safe to delete at any time: delete from products where is_demo = true;
-- ============================================================
insert into categories (name, slug, description) values
  ('Acessórios para Celular', 'acessorios-celular', 'Capinhas, suportes e mais'),
  ('Casa Inteligente', 'casa-inteligente', 'Dispositivos para facilitar o dia a dia'),
  ('Organização', 'organizacao', 'Produtos para organizar casa e escritório')
on conflict (slug) do nothing;

insert into products (name, slug, sku, description, short_description, category_id, brand, price, compare_at_price, cost, stock, status, is_demo, shipping_days)
select
  'Suporte de Celular Articulado (Produto de demonstração)',
  'suporte-celular-articulado-demo',
  'DEMO-001',
  'Produto de demonstração usado apenas para testar a plataforma LOJASLEO. Não representa estoque real.',
  'Produto de demonstração',
  c.id, 'LOJASLEO Demo', 39.90, 59.90, 14.00, 50, 'ativo', true, 7
from categories c where c.slug = 'acessorios-celular'
on conflict (slug) do nothing;

insert into products (name, slug, sku, description, short_description, category_id, brand, price, compare_at_price, cost, stock, status, is_demo, shipping_days)
select
  'Luminária LED Inteligente (Produto de demonstração)',
  'luminaria-led-inteligente-demo',
  'DEMO-002',
  'Produto de demonstração usado apenas para testar a plataforma LOJASLEO. Não representa estoque real.',
  'Produto de demonstração',
  c.id, 'LOJASLEO Demo', 89.90, null, 32.00, 20, 'ativo', true, 10
from categories c where c.slug = 'casa-inteligente'
on conflict (slug) do nothing;

insert into settings (key, value) values
  ('whatsapp_number', '"5500000000000"'),
  ('store_name', '"LOJASLEO"'),
  ('view_dedupe_minutes', '30')
on conflict (key) do nothing;
