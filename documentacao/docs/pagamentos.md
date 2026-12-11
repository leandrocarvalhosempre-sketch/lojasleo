# Pagamentos

## Funcionamento atual

A loja não possui integração com gateway de pagamento. O pedido é criado com
status `aguardando_pagamento`; cliente e loja combinam como pagar. Depois de
confirmar o recebimento diretamente no serviço financeiro, o administrador
marca o pedido como `pago` no painel.

Não confirme pagamento com base apenas em comprovante ou redirecionamento do
navegador. Confira a transação na conta da loja. Depois, atualize o pedido para
`enviado` e, quando entregue, para `entregue`. O cliente pode cancelar enquanto
o pedido ainda aguarda pagamento; ao cancelar, o estoque é reposto.

## Uma futura integração

Uma integração com Pix ou gateway exige implementação e testes próprios. O
fluxo deve:

1. Criar a cobrança no servidor usando o valor calculado pelo backend.
2. Guardar o identificador do pagamento e relacioná-lo ao pedido.
3. Validar a assinatura dos webhooks do provedor antes de alterar o pedido.
4. Processar notificações de forma idempotente e permitir apenas transições de
   status válidas.
5. Guardar credenciais em variáveis de ambiente, nunca no navegador ou no Git.
6. Testar primeiro no ambiente de sandbox do provedor.

Não existe atualmente rota de webhook nem variável de ambiente de gateway
configurada no projeto.
