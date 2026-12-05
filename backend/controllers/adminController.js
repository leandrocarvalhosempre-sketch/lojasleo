// Controller da área administrativa.
const resumoService = require('../services/resumoService');

// GET /api/admin/resumo: números do painel
async function resumo(req, res, next) {
  try {
    res.json({ sucesso: true, resumo: await resumoService.obter() });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { resumo };
