// Model de produtos: só funções que mexem na tabela "produtos".
const db = require('../database/database');

// Prepara um texto para o LIKE (% e _ passam a valer como letras comuns)
function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, (c) => '\\' + c);
}

// Cria um produto e devolve o id. Por padrão nasce OCULTO (ativo = 0),
// porque só pode ficar visível depois de ter pelo menos 1 imagem.
async function criar({ nome, descricao, precoCentavos, ativo = false, estoque = null, categoria = null }) {
  const resultado = await db.executar(
    'INSERT INTO produtos (nome, descricao, preco_centavos, ativo, estoque, categoria) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, descricao || null, precoCentavos, ativo ? 1 : 0, estoque, categoria]
  );
  return resultado.id;
}

// Lista os produtos ativos (vitrine). Aceita busca por texto e filtro por categoria.
function listarAtivos({ busca, categoria } = {}) {
  const condicoes = ['ativo = 1'];
  const parametros = [];

  if (busca) {
    const termo = '%' + escaparLike(busca) + '%';
    condicoes.push("(nome LIKE ? ESCAPE '\\' OR descricao LIKE ? ESCAPE '\\' OR categoria LIKE ? ESCAPE '\\')");
    parametros.push(termo, termo, termo);
  }
  if (categoria) {
    condicoes.push('categoria = ?');
    parametros.push(categoria);
  }

  return db.buscarTodos(
    `SELECT * FROM produtos WHERE ${condicoes.join(' AND ')} ORDER BY id DESC LIMIT 200`,
    parametros
  );
}

// Categorias que têm pelo menos um produto ativo
async function listarCategorias() {
  const linhas = await db.buscarTodos(
    `SELECT DISTINCT categoria FROM produtos
     WHERE ativo = 1 AND categoria IS NOT NULL AND categoria <> '' ORDER BY categoria`
  );
  return linhas.map((l) => l.categoria);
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
async function atualizar(id, { nome, descricao, precoCentavos, ativo, estoque, categoria }) {
  const resultado = await db.executar(
    `UPDATE produtos
     SET nome = ?, descricao = ?, preco_centavos = ?, ativo = ?, estoque = ?, categoria = ?
     WHERE id = ?`,
    [nome, descricao || null, precoCentavos, ativo ? 1 : 0, estoque, categoria, id]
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

// Tira do estoque. Só funciona se o produto CONTROLA estoque e tem quantidade suficiente
// (a checagem e a baixa acontecem juntas: dois clientes não levam a mesma última unidade).
async function reduzirEstoque(id, quantidade) {
  const resultado = await db.executar(
    'UPDATE produtos SET estoque = estoque - ? WHERE id = ? AND estoque IS NOT NULL AND estoque >= ?',
    [quantidade, id, quantidade]
  );
  return resultado.alteracoes > 0;
}

// Devolve ao estoque (pedido cancelado). Não faz nada se o produto não controla estoque.
async function devolverEstoque(id, quantidade) {
  await db.executar(
    'UPDATE produtos SET estoque = estoque + ? WHERE id = ? AND estoque IS NOT NULL',
    [quantidade, id]
  );
}

module.exports = {
  criar,
  listarAtivos,
  listarCategorias,
  listarAtivosPorIds,
  listarTodos,
  buscarPorId,
  atualizar,
  excluir,
  contar,
  reduzirEstoque,
  devolverEstoque,
};
