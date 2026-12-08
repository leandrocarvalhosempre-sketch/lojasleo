// admin-pedidos.js - seção "Pedidos" do painel: ver pedidos, confirmar pagamento,
// marcar como enviado (com código de rastreio), entregue ou cancelar.
// Depende de api.js, utilidades.js, pedido-comum.js e admin-menu.js (mostrarAviso, atualizarBadge).

// Próximos passos possíveis para cada status: [novo status, texto do botão, classe do botão].
// Mesmas regras de backend/services/pedidoService.js (o servidor confere de novo).
const PROXIMOS_PASSOS = {
  aguardando_pagamento: [
    ['pago', 'Confirmar pagamento', 'btn-primary'],
    ['cancelado', 'Cancelar pedido', 'btn-outline-danger'],
  ],
  pago: [
    ['enviado', 'Marcar como enviado', 'btn-primary'],
    ['cancelado', 'Cancelar pedido', 'btn-outline-danger'],
  ],
  enviado: [['entregue', 'Marcar como entregue', 'btn-primary']],
  entregue: [],
  cancelado: [],
};

const listaPedidosAdmin = document.getElementById('lista-pedidos');
const filtroStatus = document.getElementById('filtro-status-pedido');
let todosPedidos = [];

// Cria o cartão de um pedido
function criarCartaoPedidoAdmin(pedido) {
  const cartao = criarElemento('div', 'card shadow');
  const corpo = criarElemento('div', 'card-body');

  // Cabeçalho: número, data, status
  const cabecalho = criarElemento('div', 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2');
  const titulo = criarElemento('div');
  titulo.append(
    criarElemento('strong', '', 'Pedido #' + pedido.id),
    criarElemento('span', 'text-muted small ms-2', formatarData(pedido.criado_em))
  );
  cabecalho.append(titulo, criarEtiquetaStatus(pedido.status));
  corpo.appendChild(cabecalho);

  // Cliente
  corpo.appendChild(
    criarElemento('div', 'small mb-3', 'Cliente: ' + pedido.cliente.nome + ' \u00b7 ' + pedido.cliente.email)
  );

  corpo.append(criarListaItens(pedido));
  corpo.append(criarElemento('div', 'fw-semibold small mt-3 mb-1', 'Entrega'), criarEndereco(pedido.entrega));
  if (pedido.observacoes) {
    corpo.appendChild(criarElemento('div', 'small text-muted texto-mensagem mt-2', 'Observações: ' + pedido.observacoes));
  }
  if (pedido.codigo_rastreio) {
    corpo.appendChild(criarElemento('div', 'small mt-2', 'Código de rastreio: ' + pedido.codigo_rastreio));
  }

  // Ações
  const passos = PROXIMOS_PASSOS[pedido.status] || [];
  if (passos.length > 0) {
    const acoes = criarElemento('div', 'd-flex flex-wrap align-items-center gap-2 mt-3');

    // Ao marcar como enviado, dá para informar o código de rastreio
    let campoRastreio = null;
    if (passos.some((p) => p[0] === 'enviado')) {
      campoRastreio = criarElemento('input', 'form-control form-control-sm campo-rastreio');
      campoRastreio.type = 'text';
      campoRastreio.maxLength = 60;
      campoRastreio.placeholder = 'Código de rastreio (opcional)';
      acoes.appendChild(campoRastreio);
    }

    passos.forEach(([status, texto, classe]) => {
      acoes.appendChild(
        criarBotao(texto, classe, () => mudarStatus(pedido, status, campoRastreio ? campoRastreio.value : ''))
      );
    });
    corpo.appendChild(acoes);
  }

  cartao.appendChild(corpo);
  return cartao;
}

// Desenha a lista respeitando o filtro de status
function desenharPedidos() {
  const status = filtroStatus.value;
  const filtrados = todosPedidos.filter((p) => !status || p.status === status);
  listaPedidosAdmin.replaceChildren();

  if (filtrados.length === 0) {
    listaPedidosAdmin.appendChild(criarElemento('p', 'text-muted', 'Nenhum pedido encontrado.'));
    return;
  }
  filtrados.forEach((p) => listaPedidosAdmin.appendChild(criarCartaoPedidoAdmin(p)));
}

// Busca os pedidos no servidor e desenha
async function carregarPedidos() {
  todosPedidos = (await api('GET', '/pedidos')).pedidos;
  desenharPedidos();
  atualizarBadge();
}

// Muda o status de um pedido
async function mudarStatus(pedido, status, rastreio) {
  if (status === 'cancelado' && !window.confirm('Cancelar o pedido #' + pedido.id + '?')) return;
  try {
    await api('PATCH', '/pedidos/' + pedido.id + '/status', { status, codigo_rastreio: rastreio });
    mostrarAviso('Pedido #' + pedido.id + ' atualizado', 'success');
    await carregarPedidos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

filtroStatus.addEventListener('change', desenharPedidos);
