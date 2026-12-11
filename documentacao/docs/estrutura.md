# Estrutura do projeto

## Diretórios principais

- `frontend/`: fontes HTML, CSS, JavaScript e imagens da loja e do painel.
- `public/`: arquivos gerados pelo build para servir estaticamente na Vercel.
  Edite as fontes em `frontend/`, não os arquivos gerados aqui.
- `backend/`: aplicação Express, API, regras de negócio e acesso a dados.
- `backend/database/`: drivers SQLite e Postgres, schemas e inicialização.
- `backend/test/`: testes automáticos; os testes de integração usam bancos
  temporários.
- `documentacao/`: referência da API e guias de operação.

## Build e execução

`npm run build` copia `frontend/` para `public/` e empacota o cliente de upload
do Vercel Blob. O comando `npm start` executa esse build antes de iniciar o
servidor.

Localmente, a aplicação usa SQLite e pode salvar mídias em `backend/uploads/`.
Na Vercel, `server.js` expõe o Express como Function, os arquivos de `public/`
são servidos pelo CDN, o banco é Postgres no Neon e as mídias ficam no Vercel
Blob. O disco da Function não é armazenamento persistente.

## Fluxo da API

Uma requisição segue, em geral:

1. `backend/routes/` seleciona a rota e aplica autenticação, perfil e limite.
2. `backend/controllers/` recebe os dados HTTP, chama o serviço e prepara a
   resposta.
3. `backend/services/` aplica regras como preço, frete, estoque e transições de
   pedidos.
4. `backend/models/` executa consultas por meio de `backend/database/`.

O schema é criado e atualizado durante a inicialização. As alterações são
mantidas nos schemas SQLite e Postgres para suportar os dois ambientes.

No frontend, os scripts compartilhados e os scripts de cada página são
carregados na ordem declarada no HTML; no painel, `admin-menu.js` é carregado
por último, pois chama as funções das seções.

Para ver as rotas disponíveis, consulte [API](../api/api.md).
