const config = require('../config');
const db = require('../database/database');
const logger = require('../utils/logger');
const schema =
  config.dbClient === 'postgres'
    ? require('../database/postgresSchema')
    : require('../database/schema');
const { garantirAdmin } = require('./adminService');

let inicializacao;

function inicializar() {
  if (!inicializacao) {
    inicializacao = (async () => {
      await db.conectar();
      await schema.criarTabelas();
      await garantirAdmin();
      logger.info('Banco de dados pronto');
    })().catch((erro) => {
      inicializacao = null;
      throw erro;
    });
  }
  return inicializacao;
}

module.exports = { inicializar };
