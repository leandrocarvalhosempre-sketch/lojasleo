// Controller de mensagens: recebe a requisição, chama o service e responde.
const mensagemService = require('../services/mensagemService');

// ---------- Cliente logado ----------

// POST /api/mensagens: cliente envia mensagem nova
async function enviar(req, res, next) {
  try {
    await mensagemService.enviar(req.usuario, req.body);
    res.status(201).json({ sucesso: true, mensagem: 'Mensagem enviada! Você verá a resposta em "Minhas mensagens".' });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/mensagens/minhas: conversas do cliente
async function minhas(req, res, next) {
  try {
    res.json({ sucesso: true, mensagens: await mensagemService.listarDoCliente(req.usuario.id) });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/mensagens/minhas/novas: quantas respostas novas da loja
async function novasDoCliente(req, res, next) {
  try {
    res.json({ sucesso: true, novas: await mensagemService.contarNovasDoCliente(req.usuario.id) });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/mensagens/minhas/vistas: marca as respostas como vistas
async function marcarVistas(req, res, next) {
  try {
    await mensagemService.marcarVistasDoCliente(req.usuario.id);
    res.json({ sucesso: true });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/mensagens/minhas/:id/respostas: cliente continua a conversa
async function responderComoCliente(req, res, next) {
  try {
    await mensagemService.responderComoCliente(req.usuario.id, Number(req.params.id), req.body.texto);
    res.status(201).json({ sucesso: true });
  } catch (erro) {
    next(erro);
  }
}

// ---------- Admin ----------

// GET /api/mensagens
async function listar(req, res, next) {
  try {
    res.json({ sucesso: true, mensagens: await mensagemService.listarAdmin() });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/mensagens/:id/respostas: a loja responde
async function responderComoAdmin(req, res, next) {
  try {
    await mensagemService.responderComoAdmin(Number(req.params.id), req.body.texto);
    res.status(201).json({ sucesso: true, mensagem: 'Resposta enviada' });
  } catch (erro) {
    next(erro);
  }
}

// PATCH /api/mensagens/:id/lida   corpo: { "lida": true }
async function marcarLida(req, res, next) {
  try {
    await mensagemService.marcarLida(Number(req.params.id), req.body.lida);
    res.json({ sucesso: true });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/mensagens/:id
async function excluir(req, res, next) {
  try {
    await mensagemService.excluir(Number(req.params.id));
    res.json({ sucesso: true, mensagem: 'Mensagem excluída' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  enviar,
  minhas,
  novasDoCliente,
  marcarVistas,
  responderComoCliente,
  listar,
  responderComoAdmin,
  marcarLida,
  excluir,
};
