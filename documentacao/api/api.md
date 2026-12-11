# API da LojasLeo

Todas as rotas ficam sob `/api`. As respostas são JSON, exceto a exportação
CSV. Rotas protegidas exigem `Authorization: Bearer <token>`, obtido em
`POST /api/auth/login`. Erros seguem o formato
`{"sucesso":false,"mensagem":"..."}`.

## Saúde

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/saude` | Público | Verifica se o serviço está ativo. |
| GET | `/api/saude/banco` | Público | Verifica a conexão com o banco. |

## Autenticação

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/auth/cadastro` | Público | Cria conta com `nome`, `email` e `senha`; a conta começa sem e-mail confirmado. |
| POST | `/api/auth/verificar-email` | Público | Confirma o e-mail com `token`. |
| POST | `/api/auth/reenviar-verificacao` | Público | Solicita novo link com `email`. A resposta não revela se a conta existe. |
| POST | `/api/auth/login` | Público | Recebe `email` e `senha`; retorna o token de sessão. |
| POST | `/api/auth/esqueci-senha` | Público | Solicita recuperação com `email`. A resposta não revela se a conta existe. |
| POST | `/api/auth/redefinir-senha` | Público | Define `novaSenha` usando o `token` de recuperação. |
| GET | `/api/auth/perfil` | Cliente logado | Retorna os dados da sessão atual. |

Em desenvolvimento, sem SMTP configurado, a API pode incluir o token de
confirmação ou recuperação na resposta para testes. Não use esses tokens como
fluxo de produção. Atualmente, o fluxo de recuperação de senha não envia o
token por e-mail; não dependa dele em produção.

## Usuários e painel

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/usuarios` | Administrador | Lista clientes. |
| GET | `/api/admin/resumo` | Administrador | Retorna os indicadores do painel. |

## Produtos e mídias

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/produtos` | Público | Lista produtos ativos; filtros opcionais `q` e `categoria`. |
| GET | `/api/produtos/categorias` | Público | Lista categorias com produtos ativos. |
| POST | `/api/produtos/carrinho` | Público | Atualiza os dados dos produtos do carrinho; recebe `ids`. |
| GET | `/api/produtos/:id` | Público | Retorna detalhes de um produto ativo. |
| GET | `/api/produtos/admin` | Administrador | Lista todos os produtos, inclusive ocultos. |
| POST | `/api/produtos` | Administrador | Cria produto com `nome`, `preco`, e campos opcionais `descricao`, `categoria` e `estoque`; nasce oculto. |
| PUT | `/api/produtos/:id` | Administrador | Atualiza o produto. Para `ativo: true`, precisa ter imagem. |
| DELETE | `/api/produtos/:id` | Administrador | Exclui o produto e suas mídias. |
| POST | `/api/produtos/:id/midias/upload-token` | Administrador | Inicia upload direto de mídia ao Vercel Blob. |
| POST | `/api/produtos/:id/midias/blob` | Administrador | Verifica e registra a mídia enviada ao Blob. |
| POST | `/api/produtos/:id/midias` | Administrador, local | Recebe o arquivo binário; rota não é habilitada na Vercel. |
| DELETE | `/api/produtos/:id/midias/:midiaId` | Administrador | Remove uma mídia do produto. |

São aceitas imagens JPG, PNG e WebP (até 5 por produto, 5 MB cada) e um vídeo
MP4 de 10 a 60 segundos (até 50 MB). Na Vercel, use o fluxo de upload direto
incluído no painel.

## Mensagens

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/mensagens` | Cliente logado | Envia mensagem com `texto` e, opcionalmente, `assunto`. |
| GET | `/api/mensagens/minhas` | Cliente logado | Lista as conversas do cliente. |
| GET | `/api/mensagens/minhas/novas` | Cliente logado | Conta respostas novas da loja. |
| POST | `/api/mensagens/minhas/vistas` | Cliente logado | Marca respostas como vistas. |
| POST | `/api/mensagens/minhas/:id/respostas` | Cliente logado | Responde a uma conversa própria com `texto`. |
| GET | `/api/mensagens` | Administrador | Lista as conversas. |
| POST | `/api/mensagens/:id/respostas` | Administrador | Responde à conversa com `texto`. |
| PATCH | `/api/mensagens/:id/lida` | Administrador | Atualiza `lida` (`true` ou `false`). |
| DELETE | `/api/mensagens/:id` | Administrador | Exclui a conversa. |

## Pedidos, loja e relatórios

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/api/pedidos` | Cliente logado | Cria pedido com `itens`, `entrega`, `tipoEntrega` e `observacoes`. Preço e frete são calculados no servidor. |
| GET | `/api/pedidos/meus` | Cliente logado | Lista pedidos do cliente. |
| POST | `/api/pedidos/meus/:id/cancelar` | Cliente logado | Cancela pedido próprio ainda aguardando pagamento; repõe o estoque. |
| GET | `/api/pedidos` | Administrador | Lista os pedidos recentes. |
| PATCH | `/api/pedidos/:id/status` | Administrador | Atualiza o status e, ao enviar, pode receber `codigo_rastreio`. |
| GET | `/api/loja` | Público | Retorna dados públicos e opções de entrega da loja. |
| PUT | `/api/loja` | Administrador | Salva configurações de contato, frete e retirada. |
| GET | `/api/relatorios/vendas?dias=7\|30\|90\|365` | Administrador | Retorna o resumo e a série de vendas do período. |
| GET | `/api/relatorios/pedidos.csv?dias=7\|30\|90\|365` | Administrador | Exporta pedidos do período em CSV. |

Transições administrativas de pedido: `aguardando_pagamento` para `pago` ou
`cancelado`; `pago` para `enviado` ou `cancelado`; `enviado` para `entregue`.
Pedidos cancelados têm o estoque reposto.

## Limites de requisição

- Login e confirmação de e-mail: 20 tentativas em 15 minutos por IP.
- Cadastro: 10 tentativas por hora por IP.
- Recuperação e reenvio de e-mail: 5 tentativas em 15 minutos por IP.
- Mensagem nova: 5 tentativas em 10 minutos; resposta: 20 no mesmo período.
- Criação de pedidos: 10 tentativas por hora por IP.

Ao exceder o limite, a API responde com HTTP `429`. Os contadores ficam na
memória de cada processo e reiniciam quando a instância reinicia. Eles usam
`req.ip`; como o Express não configura `trust proxy` neste projeto, não trate
esse mecanismo como limitação global ou como identificação garantida do IP
original atrás de um proxy.
