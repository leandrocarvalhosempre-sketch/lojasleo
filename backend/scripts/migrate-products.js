process.env.DB_CLIENT = 'postgres';

const fs = require('fs');
const path = require('path');
const config = require('../config');
const sqlite = require('../database/sqliteDriver');
const postgres = require('../database/database');
const schema = require('../database/postgresSchema');

async function migrar() {
  const arquivoSqlite = path.resolve(__dirname, '..', config.dbArquivo);
  if (!fs.existsSync(arquivoSqlite)) {
    throw new Error(`Banco SQLite local não encontrado: ${arquivoSqlite}`);
  }

  try {
    await sqlite.conectar();
    await postgres.conectar();
    await schema.criarTabelas();

    const produtos = await sqlite.buscarTodos(
      'SELECT id, nome, descricao, preco_centavos, ativo, criado_em FROM produtos ORDER BY id'
    );

    for (const produto of produtos) {
      await postgres.executar(
        `INSERT INTO produtos
          (id, nome, descricao, preco_centavos, ativo, criado_em)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO NOTHING`,
        [
          produto.id,
          produto.nome,
          produto.descricao,
          produto.preco_centavos,
          produto.ativo,
          produto.criado_em,
        ]
      );
    }

    await postgres.buscarUm(
      `SELECT setval(
        pg_get_serial_sequence('produtos', 'id'),
        COALESCE(MAX(id), 1),
        COUNT(*) > 0
      ) FROM produtos`
    );
    console.info(`Migração concluída: ${produtos.length} produtos processados.`);
  } finally {
    await sqlite.fechar();
  }
}

migrar().catch((erro) => {
  console.error(`Falha na migração de produtos: ${erro.message}`);
  process.exitCode = 1;
});
