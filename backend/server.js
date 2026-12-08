const app = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const { inicializar } = require('./services/startup');

// Liga o banco primeiro e só depois abre o servidor
async function iniciar() {
  await inicializar();
  return app.listen(config.porta, () => {
    logger.info(`Servidor rodando em http://localhost:${config.porta}`);
  });
}

if (require.main === module) {
  iniciar().catch((erro) => {
    logger.erro(`Falha ao iniciar: ${erro.message}`);
    process.exitCode = 1;
  });
}

module.exports = app;
