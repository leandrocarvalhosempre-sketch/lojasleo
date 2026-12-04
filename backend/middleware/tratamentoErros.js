const logger = require('../utils/logger');

// Roda quando nenhuma rota respondeu: devolve erro 404
function rotaNaoEncontrada(req, res) {
  res.status(404).json({
    sucesso: false,
    mensagem: `Rota não encontrada: ${req.method} ${req.originalUrl}`,
  });
}

// Roda quando acontece um erro no sistema (note os 4 parâmetros)
function tratarErros(erro, req, res, next) {
  logger.erro(erro.message);

  res.status(erro.status || 500).json({
    sucesso: false,
    mensagem: erro.message || 'Erro interno do servidor',
  });
}

module.exports = { rotaNaoEncontrada, tratarErros };
