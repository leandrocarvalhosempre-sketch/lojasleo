// Model de agentes: CRUD completo da tabela "agentes".
const db = require('../database/database');

// Cria um agente e devolve o id
async function criar({ nome, descricao, pasta }) {
  const resultado = await db.executar(
    'INSERT INTO agentes (nome, descricao, pasta) VALUES (?, ?, ?)',
    [nome, descricao, pasta]
  );
  return resultado.id;
}

// Lista todos os agentes
function listar() {
  return db.buscarTodos('SELECT * FROM agentes ORDER BY nome');
}

// Busca um agente pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM agentes WHERE id = ?', [id]);
}

// Atualiza nome, descrição e se está ativo (1) ou inativo (0)
async function atualizar(id, { nome, descricao, ativo }) {
  const resultado = await db.executar(
    'UPDATE agentes SET nome = ?, descricao = ?, ativo = ? WHERE id = ?',
    [nome, descricao, ativo ? 1 : 0, id]
  );
  return resultado.alteracoes > 0;
}

// Exclui o agente; devolve true se algo foi excluído
async function excluir(id) {
  const resultado = await db.executar('DELETE FROM agentes WHERE id = ?', [id]);
  return resultado.alteracoes > 0;
}

module.exports = { criar, listar, buscarPorId, atualizar, excluir };
