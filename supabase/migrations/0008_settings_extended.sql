-- ============================================================
-- LOJASLEO — Migration 0008: Configurações completas da loja
-- Apenas adiciona chaves novas em `settings` (tabela já existente).
-- ============================================================
insert into settings (key, value) values
  ('store_logo_url', 'null'),
  ('store_favicon_url', 'null'),
  ('store_email', '"contato@lojasleo.com.br"'),
  ('store_social_instagram', '""'),
  ('store_social_facebook', '""'),
  ('store_address', '""'),
  ('store_service_message', '"Nosso atendimento responde em até 24h úteis."'),
  ('free_shipping_threshold', '0')
on conflict (key) do nothing;
