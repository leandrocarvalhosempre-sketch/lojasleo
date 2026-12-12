// Controller das configurações da loja.
const lojaService = require('../services/lojaService');

// GET /api/loja (público): informações que o site mostra (WhatsApp, horário, frete...)
async function obter(req, res, next) {
  try {
    res.json({ sucesso: true, loja: await lojaService.obter() });
  } catch (erro) {
    next(erro);
  }
}

// PUT /api/loja (admin): salva as configurações
async function atualizar(req, res, next) {
  try {
    const loja = await lojaService.atualizar(req.body);
    res.json({ sucesso: true, mensagem: 'Configurações salvas', loja });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { obter, atualizar };
