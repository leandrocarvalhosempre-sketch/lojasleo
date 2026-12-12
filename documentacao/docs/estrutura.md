# Como o projeto é organizado

## O caminho de um pedido (as camadas)

Quando o cliente confirma um pedido, o navegador chama `POST /api/pedidos` e a requisição passa por:

1. **`routes/pedidoRoutes.js`**: liga o endereço à função certa e aplica as proteções (limite de tentativas, login).
2. **`controllers/pedidoController.js`**: recebe os dados, chama o service e devolve a resposta. **Não tem regra de negócio.**
3. **`services/pedidoService.js`**: as regras: confere produtos, calcula preço e frete, baixa o estoque, avisa por e-mail.
4. **`models/pedidoModel.js`** e **`produtoModel.js`**: o SQL. São os únicos arquivos que falam com o banco.
5. **`database/`**: o "driver" do banco (`sqliteDriver.js`) escondido atrás de `database.js`.

Regra de ouro: **cada arquivo cuida de uma coisa só** e nenhum passa de ~300 linhas.

## Frontend

Cada página tem um `.html` (só estrutura) e um `.js` com o mesmo assunto (ex.: `carrinho.html` + `carrinho-pagina.js`).
Arquivos compartilhados: `api.js` (única porta para o servidor), `sessao.js` (login no navegador), `utilidades.js`, `carrinho.js`,
`conversa.js`, `pedido-comum.js`, `rodape.js`. A **ordem dos `<script>`** no HTML importa (um depende do outro).
Todo texto vindo do servidor é inserido com `textContent` (nunca `innerHTML`), para ninguém conseguir injetar código.

## Como acrescentar uma funcionalidade (exemplo: cupons de desconto)

1. **Banco:** em `database/schema.js`, crie a tabela `cupons` (ou use `adicionarColuna` para tabelas que já existem).
2. **Model:** `models/cupomModel.js` com as funções de SQL (criar, buscar por código...).
3. **Service:** `services/cupomService.js` com as regras (validade, valor mínimo). Use-o no `pedidoService.js`.
4. **Controller + rotas:** `controllers/cupomController.js` e `routes/cupomRoutes.js`; ligue em `routes/index.js`.
5. **Telas:** um campo no `finalizar.html` e a seção no painel (`admin-cupons.js`, mais uma linha em `SECOES` no `admin-menu.js`).
6. **Teste:** acrescente um caso em `tests/api.test.js` e atualize `documentacao/api/api.md`.

## Banco de dados

SQLite (um arquivo: `backend/database/leoagents.sqlite`). Para mudar para PostgreSQL ou MySQL no futuro, crie um novo driver em
`database/` com as mesmas funções (`conectar`, `executar`, `buscarUm`, `buscarTodos`) e acrescente-o no `database/database.js`.
Os models usam SQL simples, mas alguns trechos (`INSERT ... ON CONFLICT`, `VACUUM INTO` no backup) precisarão de ajuste.
As mudanças de tabelas ficam no `schema.js` e rodam sozinhas toda vez que o servidor liga (bancos antigos são atualizados sem perder dados).
