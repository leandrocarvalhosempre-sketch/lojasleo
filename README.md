# LojasLeo

Loja virtual com painel administrativo, API Express e banco SQLite para uso
local. A implantação usa Vercel Functions, Neon Postgres e Vercel Blob.

## Executar localmente

Requer Node.js 22 ou superior.

```powershell
npm run instalar
Copy-Item backend\.env.example backend\.env
npm start
```

Edite `backend\.env` com o e-mail e a senha do administrador. Localmente,
`DB_CLIENT=sqlite` usa o banco em `backend\database\leoagents.sqlite` e os
uploads ficam em `backend\uploads`.

- Loja: `http://localhost:3000`
- Painel: `http://localhost:3000/html/login.html`
- API: `http://localhost:3000/api`

## Vercel

O repositório é implantado pela raiz. Os HTML, CSS, JavaScript e imagens em
`public\` são servidos como arquivos estáticos; o `server.js` exporta a API
Express como Function.

1. Importe este repositório na Vercel e use `lojasleo` como nome do projeto.
   O domínio `lojasleo.vercel.app` depende de disponibilidade.
2. Associe um banco Neon e uma loja Vercel Blob ao projeto. Prefira uma região
   próxima dos usuários e mantenha a Function na mesma região do banco.
3. Configure estas variáveis no painel da Vercel, sem adicioná-las ao Git:
   - `DB_CLIENT=postgres`
   - A integração Neon fornece `DATABASE_URL` (preferida) e
     `DATABASE_URL_UNPOOLED`.
   - Conecte o Blob Store ao projeto. Para uso local, configure
     `BLOB_READ_WRITE_TOKEN`.
   - `AMBIENTE=producao`
   - `JWT_SEGREDO` (valor longo e aleatório)
   - `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`
   - `URL_SITE=https://lojasleo.vercel.app` após confirmar o domínio
4. A aplicação cria o schema e a conta administradora na inicialização. O
   banco local continua independente.

   O painel permite administrar produtos, categorias e estoque, acompanhar
   pedidos, configurar frete/retirada e consultar relatórios de vendas. O estoque
   é reservado quando o pedido é criado e devolvido se ele for cancelado. Os
   relatórios e as configurações de administração exigem uma conta admin.

   As alterações do schema adicionam as colunas necessárias ao banco existente
   durante a inicialização. Configure as opções de contato e entrega na seção
   **Configurações** do painel depois do primeiro login. Na Vercel, os logs da API
   ficam no Runtime Logs; o arquivo `backend\logs\app.log` é usado somente no
   desenvolvimento local.

O deploy é feito a partir da raiz do repositório. O comando de build copia
`frontend\` para `public\` e gera o bundle do upload direto ao Blob. A Vercel
serve os arquivos estáticos pelo CDN e executa o Express como Function.

Uploads de mídia na Vercel são enviados diretamente do navegador ao Blob, para
suportar imagens de até 5 MB e vídeos de até 50 MB sem exceder o limite de
requisição das Functions.

### Migrar os produtos locais

O script `npm run migrate:products` transfere somente os produtos do SQLite
local para o Neon; não copia usuários, credenciais, mensagens ou mídias. Ele
usa `DATABASE_URL` de `backend\.env` (arquivo local ignorado pelo Git) e pode
ser executado depois que o Neon estiver associado. O script cria o schema se
necessário e pode ser repetido sem duplicar produtos.

## Comandos

```powershell
npm run instalar
npm start
npm run dev
npm run build
```
