// Model de mensagens: só funções que mexem na tabela "mensagens".
const db = require('../database/database');

// Salva uma mensagem nova e devolve o id
async function criar({ nome, email, assunto, texto }) {
  const resultado = await db.executar(
    'INSERT INTO mensagens (nome, email, assunto, texto) VALUES (?, ?, ?, ?)',
    [nome, email, assunto || null, texto]
  );
  return resultado.id;
}

// Lista todas: as não lidas primeiro, depois as mais novas
function listar() {
  return db.buscarTodos('SELECT * FROM mensagens ORDER BY lida ASC, id DESC');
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

// Exclui uma mensagem; devolve true se algo foi excluído
async function excluir(id) {
  const resultado = await db.executar('DELETE FROM mensagens WHERE id = ?', [id]);
  return resultado.alteracoes > 0;
}

module.exports = { criar, listar, contar, marcarLida, excluir };
