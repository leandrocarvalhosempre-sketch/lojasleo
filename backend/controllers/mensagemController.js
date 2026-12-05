// Controller de mensagens: recebe a requisição, chama o service e responde.
const mensagemService = require('../services/mensagemService');

// POST /api/mensagens (público): cliente envia mensagem
async function enviar(req, res, next) {
  try {
    await mensagemService.enviar(req.body);
    res.status(201).json({ sucesso: true, mensagem: 'Mensagem enviada! Responderemos em breve.' });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/mensagens (admin)
async function listar(req, res, next) {
  try {
    res.json({ sucesso: true, mensagens: await mensagemService.listar() });
  } catch (erro) {
    next(erro);
  }
}

// PATCH /api/mensagens/:id/lida (admin) corpo: { "lida": true }
async function marcarLida(req, res, next) {
  try {
    await mensagemService.marcarLida(Number(req.params.id), req.body.lida);
    res.json({ sucesso: true });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/mensagens/:id (admin)
async function excluir(req, res, next) {
  try {
    await mensagemService.excluir(Number(req.params.id));
    res.json({ sucesso: true, mensagem: 'Mensagem excluída' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { enviar, listar, marcarLida, excluir };
