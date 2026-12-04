// Carrega as variáveis do arquivo .env para process.env
require('dotenv').config();

// Objeto com todas as configurações do sistema.
// Se a variável não existir no .env, usamos o valor padrão (depois do ||).
const config = {
  porta: process.env.PORTA || 3000,
  ambiente: process.env.AMBIENTE || 'desenvolvimento',

  // Qual banco usar: 'sqlite' (desenvolvimento), futuramente 'postgres' ou 'mysql'
  dbClient: process.env.DB_CLIENT || 'sqlite',

  // Onde fica o arquivo do SQLite (relativo à pasta backend)
  dbArquivo: process.env.DB_ARQUIVO || 'database/leoagents.sqlite',
};

// Exporta para que outros arquivos possam usar com require()
module.exports = config;
