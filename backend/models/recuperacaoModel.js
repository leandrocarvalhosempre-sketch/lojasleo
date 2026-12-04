// Model da recuperação de senha: tabela "recuperacao_senha".
const db = require('../database/database');

// Guarda um novo pedido de recuperação
async function criar({ usuarioId, tokenHash, expiraEm }) {
  await db.executar(
    'INSERT INTO recuperacao_senha (usuario_id, token_hash, expira_em) VALUES (?, ?, ?)',
    [usuarioId, tokenHash, expiraEm]
  );
}

// Busca um pedido ainda não usado pelo hash do token
function buscarPendente(tokenHash) {
  return db.buscarUm(
    'SELECT * FROM recuperacao_senha WHERE token_hash = ? AND usado = 0',
    [tokenHash]
  );
}

// Marca um pedido como usado (cada token só funciona uma vez)
async function marcarUsado(id) {
  await db.executar('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?', [id]);
}

// Invalida todos os pedidos antigos de um usuário
async function invalidarDoUsuario(usuarioId) {
  await db.executar(
    'UPDATE recuperacao_senha SET usado = 1 WHERE usuario_id = ? AND usado = 0',
    [usuarioId]
  );
}

module.exports = { criar, buscarPendente, marcarUsado, invalidarDoUsuario };
