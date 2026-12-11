# Produção e deploy

## Hospedagem

O projeto está configurado para deploy na Vercel, com:

- Node.js 22 ou superior.
- Vercel Functions para a API Express.
- Neon Postgres para dados persistentes.
- Vercel Blob para fotos e vídeos dos produtos.
- `public/` servido pelo CDN.

Não use SQLite nem a pasta local de uploads como armazenamento de produção na
Vercel: o disco das Functions não é persistente. O build e os headers estáticos
estão definidos em `vercel.json`.

## Variáveis de ambiente

Configure os segredos no painel da Vercel, no escopo de produção:

- `AMBIENTE=producao`
- `DB_CLIENT=postgres`
- `DATABASE_URL` fornecida pelo Neon; `DATABASE_URL_UNPOOLED` é fallback
- `JWT_SEGREDO` forte e exclusivo
- `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`
- `URL_SITE` com o domínio HTTPS publicado
- Conexão com Vercel Blob (`BLOB_READ_WRITE_TOKEN` quando fornecido como
  variável)
- `SMTP_HOST`, `SMTP_PORTA`, `SMTP_USUARIO`, `SMTP_SENHA` e
  `EMAIL_REMETENTE` para envio de e-mails

Use `backend/.env.example` como referência. Não comite `backend/.env` nem
compartilhe valores secretos. A aplicação valida a configuração de JWT antes
de iniciar em produção.

## Deploy e verificação

O deploy é acionado pelo repositório conectado à Vercel. O build command é
`npm run build`; os arquivos em `public/` são gerados a partir de `frontend/`.
O banco e a conta administrativa são inicializados pela aplicação. Não execute
os testes contra a URL de produção: eles criam usuários, produtos e pedidos.

Antes de publicar uma alteração:

1. Rode `npm test` localmente; os testes usam dados temporários.
2. Rode `npm run build`.
3. Confira o deploy e os Runtime Logs da Vercel.
4. Verifique `/api/saude`, `/api/saude/banco` e a página pública da loja.
5. Confirme que endpoints administrativos continuam exigindo autenticação.

O SMTP é usado para enviar confirmações de cadastro. A recuperação de senha
ainda não envia o token por e-mail; não dependa desse fluxo em produção até que
o envio seja implementado. Sem SMTP configurado, confirmações também não são
enviadas.

## Operação

- Preencha contato, frete e retirada em **Painel → Configurações**.
- Confira as mídias no Blob e os produtos na vitrine após o deploy.
- Acompanhe logs em **Vercel → Runtime Logs**; arquivos locais de log não são
  persistentes nas Functions.
- Mantenha credenciais de produção separadas de desenvolvimento e preview.
- Os limites por `req.ip` são mantidos em memória por instância; não substituem
  um serviço de rate limiting compartilhado na borda da Vercel.
