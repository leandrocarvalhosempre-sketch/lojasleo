const relatorioService = require('../services/relatorioService');

async function vendas(req, res, next) {
  try {
    res.json({
      sucesso: true,
      relatorio: await relatorioService.obter(req.query.dias || 30),
    });
  } catch (erro) {
    next(erro);
  }
}

async function pedidosCsv(req, res, next) {
  try {
    const csv = await relatorioService.gerarCsv(req.query.dias || 30);
    res
      .type('text/csv; charset=utf-8')
      .attachment(`pedidos-${req.query.dias || 30}-dias.csv`)
      .send(csv);
  } catch (erro) {
    next(erro);
  }
}

module.exports = { vendas, pedidosCsv };
