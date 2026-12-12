// Avisos automáticos por e-mail: pedidos e mensagens, para o cliente e para o admin.
// Nenhum aviso derruba a operação principal: se o e-mail falhar, só registramos no log.
const config = require('../config');
const logger = require('../utils/logger');
const emailService = require('./emailService');

const formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Endereço completo de uma página do site
function link(caminho) {
  return config.urlSite + caminho;
}

// Roda o envio sem nunca lançar erro
async function seguro(descricao, envio) {
  try {
    await envio();
  } catch (erro) {
    logger.erro(`Falha ao enviar aviso (${descricao}): ${erro.message}`);
  }
}

// Avisa o ADMIN (no e-mail configurado em ADMIN_EMAIL) que entrou um pedido
function novoPedidoParaAdmin(pedido) {
  if (!config.adminEmail) return Promise.resolve();
  return seguro('novo pedido', () =>
    emailService.enviarAviso({
      para: config.adminEmail,
      assunto: `Novo pedido #${pedido.id} - LojasLeo`,
      nome: config.adminNome,
      linhas: [`${pedido.cliente.nome} fez o pedido #${pedido.id}, no valor de ${formatoMoeda.format(pedido.total)}.`],
      botao: { texto: 'Ver pedidos', link: link('/html/admin.html#pedidos') },
    })
  );
}

// Textos de cada mudança de status
const TEXTO_STATUS = {
  pago: (id) => `Recebemos a confirmação de pagamento do pedido #${id}. Em breve ele será enviado.`,
  enviado: (id) => `O pedido #${id} foi enviado!`,
  entregue: (id) => `O pedido #${id} foi marcado como entregue. Obrigado pela compra!`,
  cancelado: (id) => `O pedido #${id} foi cancelado. Se tiver dúvidas, responda pelas mensagens do site.`,
};

// Avisa o CLIENTE que o pedido mudou de status
function statusParaCliente({ id, status, cliente_nome: nome, cliente_email: email, codigo_rastreio: rastreio }) {
  if (!TEXTO_STATUS[status]) return Promise.resolve();
  const linhas = [TEXTO_STATUS[status](id)];
  if (status === 'enviado' && rastreio) linhas.push(`Código de rastreio: ${rastreio}`);

  return seguro('status do pedido', () =>
    emailService.enviarAviso({
      para: email,
      assunto: `Pedido #${id} atualizado - LojasLeo`,
      nome,
      linhas,
      botao: { texto: 'Ver meus pedidos', link: link('/html/meus-pedidos.html') },
    })
  );
}

// Avisa o ADMIN que chegou mensagem (ou resposta) de um cliente
function mensagemParaAdmin({ nome, assunto }) {
  if (!config.adminEmail) return Promise.resolve();
  return seguro('mensagem do cliente', () =>
    emailService.enviarAviso({
      para: config.adminEmail,
      assunto: 'Nova mensagem de cliente - LojasLeo',
      nome: config.adminNome,
      linhas: [`${nome} escreveu${assunto ? ': ' + assunto : ' para a loja'}.`],
      botao: { texto: 'Ver mensagens', link: link('/html/admin.html#mensagens') },
    })
  );
}

// Avisa o CLIENTE que a loja respondeu a mensagem dele
function respostaParaCliente({ nome, email }) {
  return seguro('resposta da loja', () =>
    emailService.enviarAviso({
      para: email,
      assunto: 'A loja respondeu sua mensagem - LojasLeo',
      nome,
      linhas: ['A LojasLeo respondeu a sua mensagem. Veja a resposta no site.'],
      botao: { texto: 'Ver minhas mensagens', link: link('/html/minhas-mensagens.html') },
    })
  );
}

module.exports = { novoPedidoParaAdmin, statusParaCliente, mensagemParaAdmin, respostaParaCliente };
