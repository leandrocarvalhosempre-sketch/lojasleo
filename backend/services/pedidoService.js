// Regras de negócio dos pedidos: criar com preços do servidor, controlar estoque e frete,
// acompanhar e mudar o status.
const ErroHttp = require('../utils/erroHttp');
const { validarEntrega, validarObservacoes, normalizarItens } = require('../utils/validacaoPedido');
const pedidoModel = require('../models/pedidoModel');
const produtoModel = require('../models/produtoModel');
const lojaService = require('./lojaService');
const avisoService = require('./avisoService');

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
    tipo_entrega: p.tipo_entrega,
    subtotal: (p.total_centavos - p.frete_centavos) / 100,
    frete: p.frete_centavos / 100,
    total: p.total_centavos / 100,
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

// Devolve ao estoque os itens de um pedido cancelado
async function devolverEstoqueDoPedido(pedidoId) {
  for (const item of await pedidoModel.listarItensPorPedidos([pedidoId])) {
    if (item.produto_id !== null) await produtoModel.devolverEstoque(item.produto_id, item.quantidade);
  }
}

// Confere os produtos do carrinho com o banco: precisam existir, estar visíveis e ter estoque.
// Devolve as linhas do pedido e o subtotal (tudo com os preços do SERVIDOR).
async function conferirProdutos(itens) {
  let subtotalCentavos = 0;
  const linhas = [];

  for (const { produtoId, quantidade } of itens) {
    const produto = await produtoModel.buscarPorId(produtoId);
    if (!produto || produto.ativo !== 1) {
      throw new ErroHttp(400, 'Um dos produtos do carrinho não está mais disponível. Atualize o carrinho.');
    }

    const controlaEstoque = produto.estoque !== null && produto.estoque !== undefined;
    if (controlaEstoque && produto.estoque < quantidade) {
      throw new ErroHttp(
        400,
        produto.estoque <= 0
          ? `"${produto.nome}" está esgotado. Remova-o do carrinho.`
          : `Estoque insuficiente de "${produto.nome}" (restam ${produto.estoque}).`
      );
    }

    subtotalCentavos += produto.preco_centavos * quantidade;
    linhas.push({
      produtoId,
      nomeProduto: produto.nome,
      precoCentavos: produto.preco_centavos,
      quantidade,
      controlaEstoque,
    });
  }
  return { linhas, subtotalCentavos };
}

// Cria um pedido. O PREÇO vem sempre do banco: o que o navegador mandar é ignorado.
async function criar(usuario, dados) {
  const retirada = dados.tipoEntrega === 'retirada';

  const itens = normalizarItens(dados.itens);
  if (itens.erro) throw new ErroHttp(400, itens.erro);
  const entrega = validarEntrega(dados.entrega, retirada);
  if (entrega.erro) throw new ErroHttp(400, entrega.erro);
  const observacoes = validarObservacoes(dados.observacoes);
  if (observacoes.erro) throw new ErroHttp(400, observacoes.erro);

  const loja = await lojaService.obter();
  if (retirada && !loja.aceita_retirada) {
    throw new ErroHttp(400, 'A retirada na loja não está disponível');
  }

  const { linhas, subtotalCentavos } = await conferirProdutos(itens.itens);
  const freteCentavos = retirada ? 0 : lojaService.calcularFrete(subtotalCentavos, loja);

  // Sem transações no banco por enquanto: se algo falhar no meio, desfazemos o que já foi feito
  const reservados = [];
  let pedidoId = null;
  try {
    for (const linha of linhas) {
      if (!linha.controlaEstoque) continue;
      if (!(await produtoModel.reduzirEstoque(linha.produtoId, linha.quantidade))) {
        throw new ErroHttp(400, `Estoque insuficiente de "${linha.nomeProduto}". Atualize o carrinho.`);
      }
      reservados.push(linha);
    }

    pedidoId = await pedidoModel.criar({
      usuarioId: usuario.id,
      totalCentavos: subtotalCentavos + freteCentavos,
      freteCentavos,
      tipoEntrega: retirada ? 'retirada' : 'entrega',
      clienteNome: usuario.nome,
      clienteEmail: usuario.email,
      entrega: entrega.dados,
      observacoes: observacoes.dados,
    });
    for (const linha of linhas) {
      await pedidoModel.adicionarItem({
        pedidoId,
        produtoId: linha.produtoId,
        nomeProduto: linha.nomeProduto,
        precoCentavos: linha.precoCentavos,
        quantidade: linha.quantidade,
      });
    }
  } catch (erro) {
    if (pedidoId !== null) await pedidoModel.excluir(pedidoId);
    for (const linha of reservados) await produtoModel.devolverEstoque(linha.produtoId, linha.quantidade);
    throw erro;
  }

  const pedido = (await comItens([await pedidoModel.buscarPorId(pedidoId)]))[0];
  await avisoService.novoPedidoParaAdmin(pedido);
  return pedido;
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
  await pedidoModel.atualizarStatus(pedidoId, {
    status: 'cancelado',
    codigoRastreio: pedido.codigo_rastreio,
  });
  await devolverEstoqueDoPedido(pedidoId);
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

  await pedidoModel.atualizarStatus(pedidoId, {
    status,
    codigoRastreio: rastreio,
    marcarPago: status === 'pago',
  });
  if (status === 'cancelado') await devolverEstoqueDoPedido(pedidoId);

  await avisoService.statusParaCliente({ ...pedido, status, codigo_rastreio: rastreio });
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
  comItens,
};
