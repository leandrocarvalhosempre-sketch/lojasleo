// Model de propostas comerciais: tudo da tabela "propostas".
const db = require('../database/database');

// Salva uma proposta e devolve o id
async function criar({ empresaId, usuarioId, titulo, conteudo }) {
  const resultado = await db.executar(
    'INSERT INTO propostas (empresa_id, usuario_id, titulo, conteudo) VALUES (?, ?, ?, ?)',
    [empresaId, usuarioId, titulo, conteudo]
  );
  return resultado.id;
}

// Lista as propostas de uma empresa do usuário
function listarPorEmpresa(empresaId, usuarioId) {
  return db.buscarTodos(
    'SELECT * FROM propostas WHERE empresa_id = ? AND usuario_id = ? ORDER BY id DESC',
    [empresaId, usuarioId]
  );
}

// Busca uma proposta do usuário
function buscarPorId(id, usuarioId) {
  return db.buscarUm(
    'SELECT * FROM propostas WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
}

// Exclui uma proposta do usuário
async function excluir(id, usuarioId) {
  const resultado = await db.executar(
    'DELETE FROM propostas WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
  return resultado.alteracoes > 0;
}

module.exports = { criar, listarPorEmpresa, buscarPorId, excluir };
