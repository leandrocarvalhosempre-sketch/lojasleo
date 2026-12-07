// Model das respostas das conversas: tabela "respostas".
// autor = 'admin' (a loja respondendo) ou 'cliente' (o cliente continuando a conversa).
const db = require('../database/database');

// Salva uma resposta e devolve o id
async function criar({ mensagemId, autor, texto }) {
  const resultado = await db.executar(
    'INSERT INTO respostas (mensagem_id, autor, texto) VALUES (?, ?, ?)',
    [mensagemId, autor, texto]
  );
  return resultado.id;
}

// Respostas de várias mensagens de uma vez, na ordem em que foram escritas
function listarPorMensagens(ids) {
  if (ids.length === 0) return Promise.resolve([]);
  const interrogacoes = ids.map(() => '?').join(', ');
  return db.buscarTodos(
    `SELECT * FROM respostas WHERE mensagem_id IN (${interrogacoes}) ORDER BY id`,
    ids
  );
}

// Quantas respostas da loja o cliente ainda não viu
async function contarNaoVistasDoUsuario(usuarioId) {
  const linha = await db.buscarUm(
    `SELECT COUNT(*) AS total
     FROM respostas r JOIN mensagens m ON m.id = r.mensagem_id
     WHERE m.usuario_id = ? AND r.autor = 'admin' AND r.vista = 0`,
    [usuarioId]
  );
  return Number(linha.total);
}

// Marca como vistas todas as respostas da loja para as mensagens do cliente
async function marcarVistasDoUsuario(usuarioId) {
  await db.executar(
    `UPDATE respostas SET vista = 1
     WHERE autor = 'admin' AND vista = 0
       AND mensagem_id IN (SELECT id FROM mensagens WHERE usuario_id = ?)`,
    [usuarioId]
  );
}

module.exports = {
  criar,
  listarPorMensagens,
  contarNaoVistasDoUsuario,
  marcarVistasDoUsuario,
};
