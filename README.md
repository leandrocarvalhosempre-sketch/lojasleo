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
2. Associe um banco Neon na região `sa-east-1` e uma loja Vercel Blob ao
   projeto.
3. Configure estas variáveis no painel da Vercel, sem adicioná-las ao Git:
   - `DB_CLIENT=postgres`
   - A integração Neon da Vercel fornece `DATABASE_URL_UNPOOLED`; o app também
     aceita `DATABASE_URL` para configuração manual e migrações locais.
   - `BLOB_READ_WRITE_TOKEN` (token fornecido pela Blob Store)
   - `AMBIENTE=producao`
   - `JWT_SEGREDO` (valor longo e aleatório)
   - `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`
   - `URL_SITE=https://lojasleo.vercel.app` após confirmar o domínio
4. A aplicação cria o schema e a conta administradora na inicialização. O
   banco local continua independente.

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
