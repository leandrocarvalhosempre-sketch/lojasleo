// Model de mensagens: só funções que mexem na tabela "mensagens".
const db = require('../database/database');

// Salva uma mensagem nova (ligada à conta do cliente) e devolve o id
async function criar({ usuarioId, nome, email, assunto, texto }) {
  const resultado = await db.executar(
    'INSERT INTO mensagens (usuario_id, nome, email, assunto, texto) VALUES (?, ?, ?, ?, ?)',
    [usuarioId, nome, email, assunto || null, texto]
  );
  return resultado.id;
}

// Lista todas (admin): as não lidas primeiro, depois as mais novas
function listar() {
  return db.buscarTodos('SELECT * FROM mensagens ORDER BY lida ASC, id DESC');
}

// Lista as mensagens de UM cliente (as mais novas primeiro)
function listarPorUsuario(usuarioId) {
  return db.buscarTodos(
    'SELECT * FROM mensagens WHERE usuario_id = ? ORDER BY id DESC',
    [usuarioId]
  );
}

// Busca uma mensagem pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM mensagens WHERE id = ?', [id]);
}

// Conta o total e quantas ainda não foram lidas
async function contar() {
  const linha = await db.buscarUm(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN lida = 0 THEN 1 ELSE 0 END), 0) AS nao_lidas
     FROM mensagens`
  );
  return { total: Number(linha.total), naoLidas: Number(linha.nao_lidas) };
}

// Marca como lida (true) ou não lida (false); devolve true se achou a mensagem
async function marcarLida(id, lida) {
  const resultado = await db.executar(
    'UPDATE mensagens SET lida = ? WHERE id = ?',
    [lida ? 1 : 0, id]
  );
  return resultado.alteracoes > 0;
}

// Exclui uma mensagem (as respostas dela somem junto); true se algo foi excluído
async function excluir(id) {
  const resultado = await db.executar('DELETE FROM mensagens WHERE id = ?', [id]);
  return resultado.alteracoes > 0;
}

module.exports = {
  criar,
  listar,
  listarPorUsuario,
  buscarPorId,
  contar,
  marcarLida,
  excluir,
};
