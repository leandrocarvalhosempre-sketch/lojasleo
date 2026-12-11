// Regras de negócio dos pedidos: criar com preços do servidor, acompanhar e mudar o status.
const ErroHttp = require('../utils/erroHttp');
const {
  validarEntrega,
  validarContatoRetirada,
  validarObservacoes,
  normalizarItens,
} = require('../utils/validacaoPedido');
const pedidoModel = require('../models/pedidoModel');
const produtoModel = require('../models/produtoModel');
const lojaService = require('./lojaService');

// Para quais status cada pedido pode ir (o admin segue este caminho)
const TRANSICOES = {
  aguardando_pagamento: ['pago', 'cancelado'],
  pago: ['enviado', 'cancelado'],
  enviado: ['entregue'],
  entregue: [],
  cancelado: [],
};

// Monta um pedido como o frontend vai receber (valores de volta em reais)
function formatar(p, itens) {
  return {
    id: p.id,
    status: p.status,
    total: p.total_centavos / 100,
    subtotal: Number(p.subtotal_centavos || 0) / 100,
    frete: Number(p.frete_centavos || 0) / 100,
    tipo_entrega: p.tipo_entrega || 'entrega',
    cliente: { nome: p.cliente_nome, email: p.cliente_email },
    entrega: {
      nome: p.entrega_nome,
      telefone: p.entrega_telefone,
      cep: p.entrega_cep,
      logradouro: p.entrega_logradouro,
      numero: p.entrega_numero,
      complemento: p.entrega_complemento,
      bairro: p.entrega_bairro,
      cidade: p.entrega_cidade,
      uf: p.entrega_uf,
    },
    observacoes: p.observacoes,
    codigo_rastreio: p.codigo_rastreio,
    pago_em: p.pago_em,
    criado_em: p.criado_em,
    itens: itens.map((i) => ({
      produto_id: i.produto_id,
      nome: i.nome_produto,
      preco: i.preco_centavos / 100,
      quantidade: i.quantidade,
      subtotal: (i.preco_centavos * i.quantidade) / 100,
    })),
  };
}

// Anexa os itens a cada pedido (uma consulta só para todos)
async function comItens(pedidos) {
  const todos = await pedidoModel.listarItensPorPedidos(pedidos.map((p) => p.id));
  const grupos = {};
  for (const item of todos) {
    if (!grupos[item.pedido_id]) grupos[item.pedido_id] = [];
    grupos[item.pedido_id].push(item);
  }
  return pedidos.map((p) => formatar(p, grupos[p.id] || []));
}

// Cria um pedido. O PREÇO vem sempre do banco: o que o navegador mandar é ignorado.
async function criar(usuario, dados) {
  const itens = normalizarItens(dados.itens);
  if (itens.erro) throw new ErroHttp(400, itens.erro);
  const tipoEntrega = dados.tipoEntrega || 'entrega';
  if (!['entrega', 'retirada'].includes(tipoEntrega)) {
    throw new ErroHttp(400, 'Tipo de entrega inválido');
  }
  const configuracoesLoja = await lojaService.obter();
  if (tipoEntrega === 'retirada' && !configuracoesLoja.aceita_retirada) {
    throw new ErroHttp(400, 'A loja não está aceitando retirada no momento');
  }
  const entrega =
    tipoEntrega === 'retirada'
      ? validarContatoRetirada(dados.entrega)
      : validarEntrega(dados.entrega);
  if (entrega.erro) throw new ErroHttp(400, entrega.erro);
  const observacoes = validarObservacoes(dados.observacoes);
  if (observacoes.erro) throw new ErroHttp(400, observacoes.erro);

  let subtotalCentavos = 0;
  const linhas = [];
  for (const { produtoId, quantidade } of itens.itens) {
    const produto = await produtoModel.buscarPorId(produtoId);
    if (!produto || produto.ativo !== 1) {
      throw new ErroHttp(400, 'Um dos produtos do carrinho não está mais disponível. Atualize o carrinho.');
    }
    if (produto.estoque !== null && produto.estoque !== undefined && produto.estoque < quantidade) {
      throw new ErroHttp(400, `Estoque insuficiente para "${produto.nome}". Atualize o carrinho.`);
    }
    subtotalCentavos += produto.preco_centavos * quantidade;
    linhas.push({
      produtoId,
      nomeProduto: produto.nome,
      precoCentavos: produto.preco_centavos,
      quantidade,
    });
  }

  const freteCentavos =
    tipoEntrega === 'retirada' ||
    (configuracoesLoja.frete_gratis_acima !== null &&
      subtotalCentavos >= Math.round(configuracoesLoja.frete_gratis_acima * 100))
      ? 0
      : Math.round(configuracoesLoja.frete_fixo * 100);
  const reservados = [];
  let pedidoId;
  try {
    for (const linha of linhas) {
      if (!(await pedidoModel.ajustarEstoque(linha.produtoId, linha.quantidade))) {
        throw new ErroHttp(400, `Estoque insuficiente para "${linha.nomeProduto}". Atualize o carrinho.`);
      }
      reservados.push(linha);
    }
    pedidoId = await pedidoModel.criar({
      usuarioId: usuario.id,
      totalCentavos: subtotalCentavos + freteCentavos,
      subtotalCentavos,
      freteCentavos,
      tipoEntrega,
      clienteNome: usuario.nome,
      clienteEmail: usuario.email,
      entrega: entrega.dados,
      observacoes: observacoes.dados,
    });
    for (const linha of linhas) await pedidoModel.adicionarItem({ pedidoId, ...linha });
    return (await comItens([await pedidoModel.buscarPorId(pedidoId)]))[0];
  } catch (erro) {
    if (pedidoId) await pedidoModel.excluir(pedidoId);
    for (const linha of reservados) {
      await pedidoModel.restaurarEstoque(linha.produtoId, linha.quantidade);
    }
    throw erro;
  }
}

// ---------- Cliente ----------

async function listarDoCliente(usuarioId) {
  return comItens(await pedidoModel.listarPorUsuario(usuarioId));
}

// O cliente cancela um pedido SEU que ainda não foi pago
async function cancelarDoCliente(usuarioId, pedidoId) {
  const pedido = await pedidoModel.buscarPorId(pedidoId);
  // Pedido de outro cliente = "não encontrado" (não revela que existe)
  if (!pedido || pedido.usuario_id !== usuarioId) throw new ErroHttp(404, 'Pedido não encontrado');

  if (pedido.status !== 'aguardando_pagamento') {
    throw new ErroHttp(400, 'Este pedido já foi pago ou está em andamento. Fale conosco para cancelar.');
  }
  const atualizado = await pedidoModel.atualizarStatus(pedidoId, {
    status: 'cancelado',
    codigoRastreio: pedido.codigo_rastreio,
    statusAnterior: pedido.status,
  });
  if (!atualizado) {
    throw new ErroHttp(409, 'O pedido foi atualizado por outra operação. Atualize seus pedidos.');
  }
  const itens = await pedidoModel.listarItensPorPedidos([pedidoId]);
  for (const item of itens) {
    if (item.produto_id !== null) {
      await pedidoModel.restaurarEstoque(item.produto_id, item.quantidade);
    }
  }
}

// ---------- Admin ----------

async function listarAdmin() {
  return comItens(await pedidoModel.listarTodos());
}

// O admin muda o status seguindo as transições permitidas
async function mudarStatus(pedidoId, { status, codigoRastreio }) {
  const pedido = await pedidoModel.buscarPorId(pedidoId);
  if (!pedido) throw new ErroHttp(404, 'Pedido não encontrado');

  if (!Object.prototype.hasOwnProperty.call(TRANSICOES, status)) {
    throw new ErroHttp(400, 'Status inválido');
  }
  if (!TRANSICOES[pedido.status].includes(status)) {
    throw new ErroHttp(400, 'Não é possível mudar o pedido de "' + pedido.status + '" para "' + status + '"');
  }

  // O código de rastreio só é informado ao marcar como enviado
  let rastreio = pedido.codigo_rastreio;
  if (status === 'enviado' && typeof codigoRastreio === 'string' && codigoRastreio.trim()) {
    rastreio = codigoRastreio.trim().slice(0, 60);
  }

  const atualizado = await pedidoModel.atualizarStatus(pedidoId, {
    status,
    codigoRastreio: rastreio,
    marcarPago: status === 'pago',
    statusAnterior: pedido.status,
  });
  if (!atualizado) {
    throw new ErroHttp(409, 'O pedido foi atualizado por outra operação. Recarregue a lista e tente novamente.');
  }
  if (status === 'cancelado') {
    const itens = await pedidoModel.listarItensPorPedidos([pedidoId]);
    for (const item of itens) {
      if (item.produto_id !== null) {
        await pedidoModel.restaurarEstoque(item.produto_id, item.quantidade);
      }
    }
  }
}

// Números para o painel: pedidos que pedem uma ação do admin
async function contarPendentes() {
  const c = await pedidoModel.contarPorStatus();
  const aguardandoPagamento = c.aguardando_pagamento || 0;
  const pagosParaEnviar = c.pago || 0;
  const total = Object.values(c).reduce((soma, n) => soma + n, 0);
  return { total, aguardandoPagamento, pagosParaEnviar, pendentes: aguardandoPagamento + pagosParaEnviar };
}

module.exports = {
  criar,
  listarDoCliente,
  cancelarDoCliente,
  listarAdmin,
  mudarStatus,
  contarPendentes,
};
