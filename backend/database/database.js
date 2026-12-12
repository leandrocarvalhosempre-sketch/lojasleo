// Porta de entrada do banco de dados.
// O resto do sistema importa SOMENTE este arquivo e nunca o driver direto.
// Para trocar de banco no futuro, criamos um novo driver (ex: postgresDriver.js)
// com as mesmas 4 funções e adicionamos um "case" aqui. Nada mais muda.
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
      `DB_CLIENT "${config.dbClient}" ainda não é suportado. Use "sqlite" ou "postgres".`
    );
}

// As 4 funções que todo driver precisa ter: conectar, executar, buscarUm, buscarTodos
module.exports = driver;
