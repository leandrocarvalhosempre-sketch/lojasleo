// Model de produtos: só funções que mexem na tabela "produtos".
const db = require('../database/database');

// Cria um produto e devolve o id. Por padrão nasce OCULTO (ativo = 0),
// porque só pode ficar visível depois de ter pelo menos 1 imagem.
async function criar({ nome, descricao, precoCentavos, categoria, estoque, ativo = false }) {
  const resultado = await db.executar(
    'INSERT INTO produtos (nome, descricao, preco_centavos, categoria, estoque, ativo) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, descricao || null, precoCentavos, categoria || null, estoque, ativo ? 1 : 0]
  );
  return resultado.id;
}

// Lista só os produtos ativos (o que o cliente vê na loja)
function listarAtivos({ busca = '', categoria = '' } = {}) {
  const filtros = ['ativo = 1'];
  const parametros = [];
  if (busca) {
    filtros.push('(LOWER(nome) LIKE ? OR LOWER(COALESCE(descricao, \'\')) LIKE ?)');
    parametros.push(`%${busca.toLowerCase()}%`, `%${busca.toLowerCase()}%`);
  }
  if (categoria) {
    filtros.push('categoria = ?');
    parametros.push(categoria);
  }
  return db.buscarTodos(`SELECT * FROM produtos WHERE ${filtros.join(' AND ')} ORDER BY id DESC`, parametros);
}

function listarCategoriasAtivas() {
  return db.buscarTodos(
    "SELECT DISTINCT categoria FROM produtos WHERE ativo = 1 AND categoria IS NOT NULL AND TRIM(categoria) <> '' ORDER BY categoria"
  );
}

// Busca vários produtos ativos de uma vez, pelos ids (usado pelo carrinho)
function listarAtivosPorIds(ids) {
  if (ids.length === 0) return Promise.resolve([]);
  const interrogacoes = ids.map(() => '?').join(', ');
  return db.buscarTodos(
    `SELECT * FROM produtos WHERE ativo = 1 AND id IN (${interrogacoes})`,
    ids
  );
}

// Lista todos, inclusive inativos (o que o admin vê)
function listarTodos() {
  return db.buscarTodos('SELECT * FROM produtos ORDER BY id DESC');
}

// Busca um produto pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM produtos WHERE id = ?', [id]);
}

// Atualiza um produto; devolve true se encontrou e alterou
async function atualizar(id, { nome, descricao, precoCentavos, categoria, estoque, ativo }) {
  const resultado = await db.executar(
    `UPDATE produtos
     SET nome = ?, descricao = ?, preco_centavos = ?, categoria = ?, estoque = ?, ativo = ?
     WHERE id = ?`,
    [nome, descricao || null, precoCentavos, categoria || null, estoque, ativo ? 1 : 0, id]
  );
  return resultado.alteracoes > 0;
}

// Exclui um produto; devolve true se algo foi excluído
async function excluir(id) {
  const resultado = await db.executar('DELETE FROM produtos WHERE id = ?', [id]);
  return resultado.alteracoes > 0;
}

// Conta os produtos: total e quantos estão ativos (visíveis na loja)
async function contar() {
  const linha = await db.buscarUm(
    'SELECT COUNT(*) AS total, COALESCE(SUM(ativo), 0) AS ativos FROM produtos'
  );
  return { total: Number(linha.total), ativos: Number(linha.ativos) };
}

module.exports = {
  criar,
  listarAtivos,
  listarCategoriasAtivas,
  listarAtivosPorIds,
  listarTodos,
  buscarPorId,
  atualizar,
  excluir,
  contar,
};
