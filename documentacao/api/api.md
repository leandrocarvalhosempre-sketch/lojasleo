# API da LojasLeo

Todas as respostas são JSON (exceto o CSV). Erros vêm como `{ "sucesso": false, "mensagem": "..." }` com o código HTTP certo (400, 401, 403, 404, 429...).

Para rotas que exigem login, envie o cabeçalho `Authorization: Bearer <token>` (o token vem do `/api/auth/login`).

> Esta lista é conferida contra as rotas reais do projeto: toda rota do código aparece aqui, e vice-versa.

| Método | Endereço | Quem acessa | O que faz |
|---|---|---|---|
| `GET` | `/api/saude` | Público | Confere se o servidor está no ar. |
| `GET` | `/api/saude/banco` | Público | Confere se o banco de dados responde. |
| `POST` | `/api/auth/cadastro` | Público | Cria a conta do cliente. Corpo: `nome`, `email`, `senha`, `aceitoTermos` (obrigatório `true`). Envia o e-mail de confirmação. |
| `POST` | `/api/auth/verificar-email` | Público | Confirma o e-mail com o token do link. Corpo: `token`. |
| `POST` | `/api/auth/reenviar-verificacao` | Público | Reenvia o e-mail de confirmação. Corpo: `email`. Resposta sempre igual. |
| `POST` | `/api/auth/login` | Público | Entra e devolve o `token`. Corpo: `email`, `senha`. Erro 403 com `codigo: EMAIL_NAO_VERIFICADO` se o e-mail não foi confirmado. |
| `POST` | `/api/auth/esqueci-senha` | Público | Envia o link para criar nova senha. Corpo: `email`. Resposta sempre igual. |
| `POST` | `/api/auth/redefinir-senha` | Público | Cria a nova senha com o token do link. Corpo: `token`, `novaSenha`. |
| `GET` | `/api/auth/perfil` | Cliente logado | Dados de quem está logado. |
| `PATCH` | `/api/auth/perfil` | Cliente logado | Troca o nome. Corpo: `nome`. |
| `POST` | `/api/auth/alterar-senha` | Cliente logado | Troca a senha. Corpo: `senhaAtual`, `novaSenha`. |
| `DELETE` | `/api/auth/conta` | Cliente logado | Exclui a própria conta (apaga os dados pessoais; pedidos antigos ficam sem ligação). Corpo: `senha`. Admin não pode. |
| `GET` | `/api/usuarios` | Administrador | Lista os usuários cadastrados. |
| `GET` | `/api/produtos` | Público | Vitrine: produtos visíveis. Filtros opcionais: `?q=texto` e `?categoria=nome`. |
| `GET` | `/api/produtos/categorias` | Público | Categorias que têm produto visível. |
| `POST` | `/api/produtos/carrinho` | Público | Dados atuais dos produtos do carrinho. Corpo: `ids` (lista). |
| `GET` | `/api/produtos/admin` | Administrador | Todos os produtos, inclusive ocultos. |
| `GET` | `/api/produtos/:id` | Público | Detalhe de um produto visível (com fotos e vídeo). |
| `POST` | `/api/produtos` | Administrador | Cria produto (nasce oculto). Corpo: `nome`, `preco`, `descricao`, `estoque` (vazio = sem controle), `categoria`. |
| `PUT` | `/api/produtos/:id` | Administrador | Edita o produto. Para `ativo: true` precisa de ao menos 1 imagem. |
| `DELETE` | `/api/produtos/:id` | Administrador | Exclui o produto e apaga as fotos/vídeo do disco. |
| `POST` | `/api/produtos/:id/midias` | Administrador | Envia UM arquivo (corpo = o arquivo; `Content-Type` = tipo). Imagem JPG/PNG/WebP até 5 MB (máx. 5); vídeo MP4 de 10 a 60 s até 50 MB (máx. 1). |
| `DELETE` | `/api/produtos/:id/midias/:midiaId` | Administrador | Remove uma foto ou o vídeo. |
| `POST` | `/api/mensagens` | Cliente logado | Cliente envia mensagem à loja. Corpo: `assunto`, `texto`. |
| `GET` | `/api/mensagens/minhas` | Cliente logado | Conversas do cliente, com as respostas. |
| `GET` | `/api/mensagens/minhas/novas` | Cliente logado | Quantas respostas novas da loja o cliente ainda não viu. |
| `POST` | `/api/mensagens/minhas/vistas` | Cliente logado | Marca as respostas como vistas. |
| `POST` | `/api/mensagens/minhas/:id/respostas` | Cliente logado | Cliente responde numa conversa SUA. Corpo: `texto`. |
| `GET` | `/api/mensagens` | Administrador | Todas as conversas. |
| `POST` | `/api/mensagens/:id/respostas` | Administrador | A loja responde. Corpo: `texto`. |
| `PATCH` | `/api/mensagens/:id/lida` | Administrador | Marca como lida/não lida. Corpo: `lida` (true/false). |
| `DELETE` | `/api/mensagens/:id` | Administrador | Exclui a conversa. |
| `POST` | `/api/pedidos` | Cliente logado | Cria pedido. Corpo: `itens` [{`produtoId`,`quantidade`}], `entrega` {nome, telefone, cep, logradouro, numero, complemento, bairro, cidade, uf}, `tipoEntrega` (`entrega` ou `retirada`), `observacoes`. O preço e o frete são calculados pelo servidor. |
| `GET` | `/api/pedidos/meus` | Cliente logado | Pedidos do cliente. |
| `POST` | `/api/pedidos/meus/:id/cancelar` | Cliente logado | Cancela um pedido SEU ainda aguardando pagamento (o estoque volta). |
| `GET` | `/api/pedidos` | Administrador | Os 200 pedidos mais recentes. |
| `PATCH` | `/api/pedidos/:id/status` | Administrador | Muda o status. Corpo: `status`, `codigo_rastreio` (ao enviar). Fluxo: aguardando_pagamento → pago → enviado → entregue; cancelar só antes de enviar. |
| `GET` | `/api/loja` | Público | Configurações públicas da loja (WhatsApp, endereço, horário, frete, retirada, dados da empresa). |
| `PUT` | `/api/loja` | Administrador | Salva as configurações da loja. |
| `GET` | `/api/relatorios/vendas` | Administrador | Relatório de vendas. `?dias=7|30|90|365` (padrão 30). |
| `GET` | `/api/relatorios/pedidos.csv` | Administrador | Baixa os pedidos do período em CSV (abre no Excel). `?dias=...` |
| `GET` | `/api/admin/resumo` | Administrador | Números do painel (produtos, clientes, pedidos pendentes, mensagens novas). |

## Limites contra abuso (por IP)

- Login, confirmar e-mail e redefinir senha: 20 tentativas a cada 15 minutos.
- Cadastro: 10 por hora. Recuperação e reenvio de confirmação: 5 a cada 15 minutos.
- Mensagens novas: 5 a cada 10 minutos. Respostas do cliente: 20 a cada 10 minutos.
- Pedidos: 10 por hora.

Ao passar do limite a API responde `429`.
