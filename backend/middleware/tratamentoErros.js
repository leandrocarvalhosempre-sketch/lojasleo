const config = require('../config');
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
  const status = erro.status || 500;
  logger.erro(erro.message);

  // Erros 500 são falhas internas: em produção não mostramos o detalhe
  const esconder = status >= 500 && config.ambiente === 'producao';

  res.status(status).json({
    sucesso: false,
    mensagem: esconder ? 'Erro interno do servidor' : erro.message,
  });
}

module.exports = { rotaNaoEncontrada, tratarErros };
