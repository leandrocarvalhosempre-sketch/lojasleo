// meus-pedidos.js - o cliente vê seus pedidos, acompanha o status e cancela
// pedidos que ainda não foram pagos.
// Depende de api.js, sessao.js, utilidades.js e pedido-comum.js.

const listaPedidos = document.getElementById('lista');
const alertaPedidos = document.getElementById('alerta');

function mostrarAvisoPedidos(mensagem, tipo) {
  alertaPedidos.textContent = mensagem;
  alertaPedidos.className = 'alert alert-' + tipo;
}

// Cria o cartão de um pedido
function criarCartaoPedido(pedido) {
  const cartao = criarElemento('div', 'card shadow');
  const corpo = criarElemento('div', 'card-body');

  const cabecalho = criarElemento('div', 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-3');
  const titulo = criarElemento('div');
  titulo.append(
    criarElemento('strong', '', 'Pedido #' + pedido.id),
    criarElemento('span', 'text-muted small ms-2', formatarData(pedido.criado_em))
  );
  cabecalho.append(titulo, criarEtiquetaStatus(pedido.status));
  corpo.append(cabecalho, criarListaItens(pedido));

  corpo.append(criarElemento('div', 'fw-semibold small mt-3 mb-1', 'Entrega'), criarEndereco(pedido.entrega));
  if (pedido.observacoes) {
    corpo.appendChild(criarElemento('div', 'small text-muted texto-mensagem mt-2', 'Observações: ' + pedido.observacoes));
  }
  if (pedido.codigo_rastreio) {
    corpo.appendChild(criarElemento('div', 'small mt-2', 'Código de rastreio: ' + pedido.codigo_rastreio));
  }

  const acoes = criarElemento('div', 'd-flex flex-wrap gap-2 mt-3');
  const falar = criarElemento('a', 'btn btn-sm btn-outline-primary', 'Falar sobre este pedido');
  falar.href = '/html/contato.html?assunto=' + encodeURIComponent('Pedido #' + pedido.id);
  acoes.appendChild(falar);
  if (pedido.status === 'aguardando_pagamento') {
    acoes.appendChild(criarBotao('Cancelar pedido', 'btn-outline-danger', () => cancelar(pedido)));
  }
  corpo.appendChild(acoes);

  cartao.appendChild(corpo);
  return cartao;
}

// Busca os pedidos e desenha a lista
async function carregar() {
  const { pedidos } = await api('GET', '/pedidos/meus');
  listaPedidos.replaceChildren();

  if (pedidos.length === 0) {
    listaPedidos.appendChild(criarElemento('p', 'text-muted', 'Você ainda não fez nenhum pedido.'));
    return;
  }
  pedidos.forEach((p) => listaPedidos.appendChild(criarCartaoPedido(p)));
}

// Cancela depois de pedir confirmação
async function cancelar(pedido) {
  if (!window.confirm('Cancelar o pedido #' + pedido.id + '?')) return;
  try {
    await api('POST', '/pedidos/meus/' + pedido.id + '/cancelar');
    mostrarAvisoPedidos('Pedido cancelado', 'success');
    await carregar();
  } catch (erro) {
    mostrarAvisoPedidos(erro.message, 'danger');
  }
}

// Ao abrir: precisa estar logado
document.addEventListener('DOMContentLoaded', async () => {
  if (!usuarioLogado()) {
    window.location.href = '/html/login.html';
    return;
  }
  try {
    await carregar();
  } catch (erro) {
    limparSessao(); // login vencido: volta para entrar de novo
    window.location.href = '/html/login.html';
  }
});
