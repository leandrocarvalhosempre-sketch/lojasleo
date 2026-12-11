const lojaService = require('../services/lojaService');

async function obter(req, res, next) {
  try {
    res.json({ sucesso: true, loja: await lojaService.obter() });
  } catch (erro) {
    next(erro);
  }
}

async function salvar(req, res, next) {
  try {
    res.json({
      sucesso: true,
      mensagem: 'Configurações salvas',
      loja: await lojaService.salvar(req.body),
    });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { obter, salvar };
