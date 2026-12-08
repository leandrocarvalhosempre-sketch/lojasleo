// Controller de pedidos: recebe a requisição, chama o service e responde.
const pedidoService = require('../services/pedidoService');

// POST /api/pedidos (cliente logado)   corpo: { itens, entrega, observacoes }
async function criar(req, res, next) {
  try {
    const pedido = await pedidoService.criar(req.usuario, req.body);
    res.status(201).json({ sucesso: true, mensagem: 'Pedido criado', pedido });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/pedidos/meus (cliente logado)
async function meus(req, res, next) {
  try {
    res.json({ sucesso: true, pedidos: await pedidoService.listarDoCliente(req.usuario.id) });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/pedidos/meus/:id/cancelar (cliente logado)
async function cancelarMeu(req, res, next) {
  try {
    await pedidoService.cancelarDoCliente(req.usuario.id, Number(req.params.id));
    res.json({ sucesso: true, mensagem: 'Pedido cancelado' });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/pedidos (admin)
async function listar(req, res, next) {
  try {
    res.json({ sucesso: true, pedidos: await pedidoService.listarAdmin() });
  } catch (erro) {
    next(erro);
  }
}

// PATCH /api/pedidos/:id/status (admin)   corpo: { status, codigo_rastreio }
async function mudarStatus(req, res, next) {
  try {
    await pedidoService.mudarStatus(Number(req.params.id), {
      status: req.body.status,
      codigoRastreio: req.body.codigo_rastreio,
    });
    res.json({ sucesso: true, mensagem: 'Status atualizado' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { criar, meus, cancelarMeu, listar, mudarStatus };
