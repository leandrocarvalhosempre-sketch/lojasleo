// Porta de entrada do banco de dados.
// O resto do sistema importa SOMENTE este arquivo e nunca o driver direto.
// Os drivers expõem as mesmas quatro funções para o restante do sistema.
const config = require('../config');

let driver;

switch (config.dbClient) {
  case 'sqlite':
    driver = require('./sqliteDriver');
    break;
  case 'postgres':
    driver = require('./postgresDriver');
    break;
  default:
    throw new Error(
      `DB_CLIENT "${config.dbClient}" não é suportado. Use "sqlite" ou "postgres".`
    );
}

// As 4 funções que todo driver precisa ter: conectar, executar, buscarUm, buscarTodos
module.exports = driver;
