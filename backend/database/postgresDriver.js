const { neon } = require('@neondatabase/serverless');
const config = require('../config');

let sql;

function obterSql() {
  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL é obrigatória quando DB_CLIENT=postgres.');
  }
  if (!sql) sql = neon(config.databaseUrl, { fullResults: true });
  return sql;
}

function converterPlaceholders(comando, parametros) {
  let indice = 0;
  let convertido = '';
  let aspas = null;

  for (let posicao = 0; posicao < comando.length; posicao += 1) {
    const caractere = comando[posicao];
    if (aspas) {
      convertido += caractere;
      if (caractere === aspas) {
        if (comando[posicao + 1] === aspas) {
          convertido += comando[posicao + 1];
          posicao += 1;
        } else {
          aspas = null;
        }
      }
    } else if (caractere === "'" || caractere === '"') {
      aspas = caractere;
      convertido += caractere;
    } else if (caractere === '?') {
      convertido += `$${++indice}`;
    } else {
      convertido += caractere;
    }
  }

  if (indice !== parametros.length) {
    throw new Error(
      `Quantidade de parâmetros incompatível: esperados ${indice}, recebidos ${parametros.length}.`
    );
  }
  return convertido;
}

async function conectar() {
  await obterSql().query('SELECT 1');
}

async function executar(comando, parametros = []) {
  const sqlComPlaceholders = converterPlaceholders(comando, parametros);
  const ehInsert = /^\s*INSERT\s+INTO\b/i.test(sqlComPlaceholders);
  const sqlFinal =
    ehInsert && !/\bRETURNING\b/i.test(sqlComPlaceholders)
      ? `${sqlComPlaceholders.trim().replace(/;$/, '')} RETURNING id`
      : sqlComPlaceholders;
  const resultado = await obterSql().query(sqlFinal, parametros);

  return {
    id: resultado.rows[0] ? resultado.rows[0].id : undefined,
    alteracoes: resultado.rowCount,
  };
}

async function buscarUm(comando, parametros = []) {
  const consulta = converterPlaceholders(comando, parametros);
  const resultado = await obterSql().query(consulta, parametros);
  return resultado.rows[0] || null;
}

async function buscarTodos(comando, parametros = []) {
  const consulta = converterPlaceholders(comando, parametros);
  const resultado = await obterSql().query(consulta, parametros);
  return resultado.rows;
}

async function fechar() {
  sql = null;
}

module.exports = { conectar, executar, buscarUm, buscarTodos, fechar };
