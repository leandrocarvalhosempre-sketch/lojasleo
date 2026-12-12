# Pagamentos: como está hoje e como evoluir

## Hoje (sem integração)
1. O cliente faz o pedido → status **aguardando pagamento**.
2. Você combina o pagamento com ele (Pix, link de pagamento, mensagem no site ou WhatsApp).
3. Quando o dinheiro cai na sua conta, em **Painel → Pedidos → Confirmar pagamento** (status **pago**).
   Confira sempre no app do banco, nunca por print de comprovante.
4. Depois: marcar como enviado (com código de rastreio) e entregue. O cliente é avisado por e-mail a cada passo.

## Próximos passos
1. **MEI** (gratuito, no portal gov.br/mei): destrava conta PJ e as credenciais de produção de quem recebe pagamentos.
   Confira no portal a lista de atividades permitidas e o limite anual de faturamento.
2. **Pix com "copia e cola"** (sem API): mostrar a chave e o valor na tela do pedido; você ainda confirma à mão.
3. **Mercado Pago (Checkout)**: o cliente paga no ambiente do Mercado Pago; o Mercado Pago avisa o seu servidor (webhook) e o pedido
   vira **pago** sozinho. Precisa de site com HTTPS (o aviso não funciona em `localhost`) e das credenciais da sua conta.

## Onde encaixar no código
- Crie `services/pagamentos/mercadoPagoService.js` (um arquivo por provedor, como combinado no início do projeto).
- Crie uma rota pública `POST /api/webhooks/mercadopago` que **confere a assinatura** do aviso e chama
  `pedidoService.mudarStatus(pedidoId, { status: 'pago' })` (o mesmo caminho que o botão do painel usa, inclusive o e-mail ao cliente).
- Guarde as credenciais só no `.env` (ex.: `MERCADOPAGO_ACCESS_TOKEN`), nunca no código.
- Nunca confie no valor que o navegador manda: o total já é calculado pelo servidor em `pedidoService.criar`.
