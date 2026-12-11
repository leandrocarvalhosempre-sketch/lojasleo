# LojasLeo

Loja virtual com painel administrativo, API Express e banco SQLite para uso
local. Em produção, a implantação usa Vercel Functions, Neon Postgres e
Vercel Blob.

## Funcionalidades

- Vitrine com busca, categorias, detalhes de produtos, carrinho e checkout.
- Painel para gerenciar produtos, mídias, estoque, pedidos, mensagens e clientes.
- Frete fixo ou grátis por valor mínimo, além de retirada quando habilitada.
- Relatórios de vendas e exportação de pedidos em CSV.
- Cadastro de clientes com confirmação de e-mail, login e recuperação de senha.
- Confirmação de cadastro por e-mail via SMTP, quando configurado.

O pagamento online ainda não está integrado. Os pedidos começam aguardando
pagamento; o administrador confirma o recebimento manualmente. Consulte
[pagamentos](documentacao/docs/pagamentos.md).

## Executar localmente

Requer Node.js 22 ou superior.

```powershell
npm install
Copy-Item backend\.env.example backend\.env
npm start
```

Edite `backend\.env` e defina pelo menos `JWT_SEGREDO`, `ADMIN_EMAIL` e
`ADMIN_SENHA`. O servidor cria a conta administrativa na inicialização.
Localmente, `DB_CLIENT=sqlite` usa `backend\database\leoagents.sqlite`; as
mídias ficam em `backend\uploads`.

- Loja: `http://localhost:3000`
- Painel: `http://localhost:3000/html/login.html`
- API: `http://localhost:3000/api`

Sem SMTP, o envio de e-mail fica desativado; no modo de desenvolvimento, os
links de confirmação e recuperação podem ser usados para teste. Veja as
variáveis de e-mail em [backend/.env.example](backend/.env.example).
O envio por e-mail para recuperação de senha ainda não está integrado em
produção.

## Vercel

O deploy parte da raiz do repositório. `npm run build` copia `frontend\` para
`public\` e gera o bundle do upload direto ao Blob. A Vercel serve `public\`
como arquivos estáticos e executa `server.js` como Function.

Configure no ambiente de produção da Vercel:

- `AMBIENTE=producao`
- `DB_CLIENT=postgres` e a `DATABASE_URL` fornecida pelo Neon
- `JWT_SEGREDO`, `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`
- `URL_SITE` com o domínio público da loja
- Uma integração Vercel Blob para uploads de mídia
- Credenciais SMTP para enviar confirmações de cadastro

Não publique segredos no Git. As instruções completas estão em
[produção](documentacao/docs/producao.md).

## Comandos

| Comando | Uso |
|---|---|
| `npm start` | Gera os arquivos públicos e inicia o servidor |
| `npm run dev` | Gera os arquivos e inicia o modo de desenvolvimento |
| `npm run build` | Sincroniza `frontend\` em `public\` e gera o bundle Blob |
| `npm test` | Executa os testes usando bancos temporários |
| `npm run migrate:products` | Migra produtos locais para o Neon configurado |

## Documentação

- [API](documentacao/api/api.md)
- [Estrutura do projeto](documentacao/docs/estrutura.md)
- [Pagamentos](documentacao/docs/pagamentos.md)
- [Produção e deploy](documentacao/docs/producao.md)
