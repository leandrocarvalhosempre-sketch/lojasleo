// Liga o sistema: conecta o banco, cria as tabelas, garante o admin e abre o servidor.
const config = require('./config');
const logger = require('./utils/logger');
const db = require('./database/database');
const { criarTabelas } = require('./database/schema');
const { garantirAdmin } = require('./services/adminService');
const app = require('./app');

// Liga o banco primeiro e só depois abre o servidor
async function iniciar() {
  await db.conectar();
  await criarTabelas();
  await garantirAdmin();
  logger.info('Banco de dados pronto');

  app.listen(config.porta, () => {
    logger.info(`Servidor rodando em http://localhost:${config.porta}`);
  });
}

iniciar().catch((erro) => {
  logger.erro(`Falha ao iniciar: ${erro.message}`);
  process.exit(1);
});
