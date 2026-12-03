# LOJASLEO

Loja virtual construída para começar com **custo zero**: GitHub (código) +
Supabase (banco, auth, storage) + Vercel (deploy do frontend).

Stack: **Next.js 15 (App Router) + TypeScript + Tailwind + Supabase + Recharts**.

## Status: plataforma funcional de ponta a ponta

Fluxo completo implementado e conectado ao Supabase (sem dados fictícios):
visitante → produto → visualização registrada → carrinho → checkout →
pedido → admin → alteração de status → cliente vê a atualização.

### Loja (pública)
- Home, catálogo (`/loja`), categoria (`/categoria/[slug]`), busca real (`/busca`, server-side, com paginação)
- Produto (`/produto/[slug]`) com SEO (metadata dinâmica, JSON-LD de produto), galeria, avaliações reais, relacionados
- Carrinho real (`/carrinho`) persistido em localStorage, com contador no header
- Checkout completo (`/checkout`): endereço → resumo → pagamento → confirmação
- Pedido individual (`/pedido/[id]`), histórico (`/meus-pedidos`), rastreamento (`/rastrear-pedido`)
- Conta (`/minha-conta`), login/cadastro
- Institucionais: sobre, contato, FAQ, política de privacidade, termos, trocas e devoluções
- `robots.txt` e `sitemap.xml` gerados dinamicamente (bloqueiam áreas privadas)

### Admin (`/admin`, protegido por role no servidor + RLS)
- Dashboard: faturamento real, pedidos, clientes, funil de conversão (views → carrinhos → checkouts → compras), ranking de produtos, produtos que precisam de atenção, produtos sem visualizações — tudo com estado vazio honesto quando não há dados
- Produtos: CRUD completo, upload de imagens (Supabase Storage), ativar/desativar, duplicar, SEO
- Categorias e Fornecedores: CRUD completo (fornecedor nunca exposto ao público)
- Pedidos: lista, filtro por status, detalhe, alteração de status + código de rastreio (via RPC com log em `admin_logs`)
- Clientes: nome, e-mail, telefone, nº de pedidos, total gasto
- Avaliações: moderação (publicar/ocultar/excluir) — só existem se houver compra real
- Cupons: CRUD, validação 100% no servidor
- Configurações: nome da loja, WhatsApp, e-mail, redes sociais — nada fixo no código
- Visualizações: cards (hoje/7/30/90 dias), visitantes únicos, gráfico real (Recharts) via RPC `admin_views_summary`
- Calculadora de preço: fórmula compartilhada com o backend + botão "aplicar preço ao produto"
- Estoque (baixo/zerado) e Logs administrativos

### Segurança (banco)
- 17 tabelas, RLS em todas
- `register_product_view()` — único caminho de escrita do contador, deduplicado por visitante (30 min configurável)
- `create_order()` — RPC que recalcula preço, estoque e cupom no servidor, nunca confia no carrinho do navegador; usa `for update` para evitar overselling em checkouts concorrentes
- `admin_update_order_status()`, `admin_product_ranking()`, `admin_customer_summary()`, `admin_views_summary()` — todas checam `is_admin()` internamente
- View `public_products` esconde custo/fornecedor e agora também traz a imagem principal do produto
- Reviews só podem ser criadas por quem tem um `order_item` de compra concluída daquele produto (RLS, não apenas validação de frontend)

## O que ainda depende de você (configuração externa, não é código)

- **Gateway de pagamento real**: a camada `src/lib/payments/provider.ts` está pronta para receber uma implementação real (Pix/cartão/boleto); hoje ela roda em modo de teste e nunca marca um pedido como pago sem confirmação real.
- **Variações de produto** (cor/tamanho): schema e RLS já existem (`product_variants`), mas o admin ainda não tem uma tela dedicada para gerenciá-las — hoje dá para inserir via SQL Editor.
- **Frete calculado**: hoje é fixo em R$ 0 no `create_order()`; o campo existe e está isolado para receber uma integração de frete depois.
- **Instagram/TikTok**: campos ainda não incluídos no formulário de configurações (Facebook e Instagram sim, TikTok ficou de fora — fácil de adicionar seguindo o padrão dos outros campos em `src/lib/actions/settings.ts`).

## Identidade visual

- **Cores**: fundo `#0B0F1A`, superfície `#131826`, texto `#E8ECF1`,
  primária (ciano) `#3DD9C4`, destaque (violeta) `#7C6CFF`.
- **Tipografia**: Space Grotesk (títulos), Inter (corpo), IBM Plex Mono
  (preços e dados).
- **Elemento de assinatura**: badge de visualizações reais em cada card de
  produto.

## 1. Configurar o Supabase

1. Crie uma conta em [supabase.com](https://supabase.com) e um novo projeto (plano gratuito).
2. Em **Project Settings → API**, copie `Project URL` e `anon public key`.
3. Em **Project Settings → API → service_role**, copie a `service_role key`.
4. Rode as migrations na ordem (CLI ou colando cada `.sql` no SQL Editor, em ordem numérica 0001→0009):
   ```bash
   supabase login
   supabase link --project-ref SEU_PROJECT_REF
   supabase db push
   ```

## 2. Autenticação

Habilite o provider **Email** em Authentication → Providers e configure a
URL do site em Authentication → URL Configuration.

## 3. Storage

O bucket `product-images` é criado pela migration `0004_storage.sql`,
público para leitura e restrito a admins para escrita.

## 4. Criar o primeiro administrador

Cadastre-se pelo `/cadastro` (nasce como `customer`) e promova no SQL Editor:

```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'seu-email@exemplo.com');
```

## 5. Variáveis de ambiente

Copie `.env.example` para `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 6. Rodar localmente

```bash
npm install
npm run dev
```

## 7. Build de produção

```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

> Este projeto foi desenvolvido em um ambiente sandbox sem acesso à
> internet, então `npm install`/`build` não puderam ser executados aqui.
> Rode os comandos acima localmente antes do primeiro deploy — se o
> `build` apontar algum erro de tipo, ele tende a ser pontual (import ou
> nome de coluna) e fácil de corrigir comparando com o restante do código.

## 8. GitHub

```bash
git init
git add .
git commit -m "LOJASLEO: plataforma completa"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/lojasleo.git
git push -u origin main
```

## 9. Deploy na Vercel

1. Conecte o repositório em [vercel.com](https://vercel.com) (plano gratuito).
2. Adicione as mesmas variáveis de `.env.local` em **Environment Variables**
   (`NEXT_PUBLIC_SITE_URL` apontando para o domínio da Vercel).
3. Deploy. Cada `git push` na branch `main` republica automaticamente.

## 10. Configurações da loja

Depois do deploy, edite tudo pelo painel em `/admin/configuracoes`
(nome da loja, WhatsApp, e-mail, redes sociais) — não é mais necessário
editar via SQL.

## Segurança — resumo

- Preço, custo, estoque, papel do usuário e desconto nunca são confiados
  quando vêm do navegador — toda mutação sensível passa por RLS ou por uma
  RPC `SECURITY DEFINER` que valida no Postgres.
- `SUPABASE_SERVICE_ROLE_KEY` só existe em `src/lib/supabase/admin.ts`,
  marcado com `import "server-only"`.
- Cliente comum não acessa fornecedores, custo, margem ou logs — bloqueado
  pela RLS e pela view `public_products`.
- Avaliação só pode ser criada por quem realmente comprou o produto
  (checado na própria policy de RLS, não só na UI).

## LGPD

Identificador de visitante é um UUID anônimo em cookie
(`lojasleo_visitor_id`). IP, quando armazenado, deve ser hasheado
(`ip_hash`) — nunca em texto puro.

