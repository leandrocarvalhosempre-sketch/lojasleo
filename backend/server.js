const app = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const { inicializar } = require('./services/startup');

async function iniciar() {
  await inicializar();
  app.listen(config.porta, () => {
    logger.info(`Servidor rodando em http://localhost:${config.porta}`);
  });
}

if (require.main === module) {
  iniciar().catch((erro) => {
    logger.erro(`Falha ao iniciar: ${erro.message}`);
    process.exit(1);
  });
}

module.exports = app;
