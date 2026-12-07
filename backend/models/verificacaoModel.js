// Model da confirmação de e-mail: tabela "verificacao_email".
const db = require('../database/database');

// Guarda um novo pedido de confirmação
async function criar({ usuarioId, tokenHash, expiraEm }) {
  await db.executar(
    'INSERT INTO verificacao_email (usuario_id, token_hash, expira_em) VALUES (?, ?, ?)',
    [usuarioId, tokenHash, expiraEm]
  );
}

// Busca um pedido ainda não usado pelo hash do token
function buscarPendente(tokenHash) {
  return db.buscarUm(
    'SELECT * FROM verificacao_email WHERE token_hash = ? AND usado = 0',
    [tokenHash]
  );
}

// Marca um pedido como usado (cada link só funciona uma vez)
async function marcarUsado(id) {
  await db.executar('UPDATE verificacao_email SET usado = 1 WHERE id = ?', [id]);
}

// Invalida os links antigos de um usuário (só o mais novo vale)
async function invalidarDoUsuario(usuarioId) {
  await db.executar(
    'UPDATE verificacao_email SET usado = 1 WHERE usuario_id = ? AND usado = 0',
    [usuarioId]
  );
}

module.exports = { criar, buscarPendente, marcarUsado, invalidarDoUsuario };
