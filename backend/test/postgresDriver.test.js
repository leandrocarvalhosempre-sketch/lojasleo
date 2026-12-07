const assert = require('node:assert/strict');
const Module = require('node:module');
const { beforeEach, test } = require('node:test');

const consultas = [];
const carregarModulo = Module._load;

process.env.DATABASE_URL = '';
process.env.DATABASE_URL_UNPOOLED = 'postgres://test.invalid/test';
Module._load = function (request, parent, isMain) {
  if (request === '@neondatabase/serverless') {
    return {
      neon: () => ({
        query: async (comando, parametros = []) => {
          consultas.push({ comando, parametros });
          return {
            rows: comando.includes('RETURNING id') ? [{ id: 42 }] : [{ valor: 'ok' }],
            rowCount: 1,
          };
        },
      }),
    };
  }
  return carregarModulo.call(this, request, parent, isMain);
};

const db = require('../database/postgresDriver');
Module._load = carregarModulo;

beforeEach(() => {
  consultas.length = 0;
});

test('converte placeholders e devolve o ID do INSERT', async () => {
  const resultado = await db.executar(
    'INSERT INTO produtos (nome, preco_centavos) VALUES (?, ?)',
    ['Produto', 1500]
  );

  assert.deepEqual(consultas[0], {
    comando:
      'INSERT INTO produtos (nome, preco_centavos) VALUES ($1, $2) RETURNING id',
    parametros: ['Produto', 1500],
  });
  assert.equal(resultado.id, 42);
  assert.equal(resultado.alteracoes, 1);
});

test('recusa quantidade incorreta de parâmetros', async () => {
  await assert.rejects(
    db.buscarUm('SELECT * FROM produtos WHERE id = ?', []),
    /Quantidade de parâmetros incompatível/
  );
  assert.equal(consultas.length, 0);
});

test('preserva interrogações dentro de literais SQL', async () => {
  await db.buscarUm("SELECT '?' AS marcador WHERE id = ?", [7]);
  assert.equal(consultas[0].comando, "SELECT '?' AS marcador WHERE id = $1");
});
