// Controller dos relatórios (somente admin).
const relatorioService = require('../services/relatorioService');

// GET /api/relatorios/vendas?dias=30
async function vendas(req, res, next) {
  try {
    res.json({ sucesso: true, relatorio: await relatorioService.vendas((req.query || {}).dias) });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/relatorios/pedidos.csv?dias=30  -> baixa um arquivo que abre no Excel
async function pedidosCsv(req, res, next) {
  try {
    const { dias, csv } = await relatorioService.pedidosCsv((req.query || {}).dias);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="pedidos-${dias}-dias.csv"`);
    res.send(csv);
  } catch (erro) {
    next(erro);
  }
}

module.exports = { vendas, pedidosCsv };
