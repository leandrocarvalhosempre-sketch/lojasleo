// Model de empresas: tudo da tabela "empresas".
// Toda consulta filtra por usuario_id para um usuário nunca ver dados de outro.
const db = require('../database/database');

// Cadastra uma empresa e devolve o id
async function criar(dados) {
  const resultado = await db.executar(
    `INSERT INTO empresas
      (usuario_id, agente_id, nome, segmento, cidade, telefone, email, site, origem, oportunidade)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dados.usuarioId,
      dados.agenteId || null,
      dados.nome,
      dados.segmento || null,
      dados.cidade || null,
      dados.telefone || null,
      dados.email || null,
      dados.site || null,
      dados.origem || null,
      dados.oportunidade || null,
    ]
  );
  return resultado.id;
}

// Lista as empresas de um usuário (as mais novas primeiro)
function listarPorUsuario(usuarioId) {
  return db.buscarTodos(
    'SELECT * FROM empresas WHERE usuario_id = ? ORDER BY id DESC',
    [usuarioId]
  );
}

// Busca uma empresa, garantindo que pertence ao usuário
function buscarPorId(id, usuarioId) {
  return db.buscarUm(
    'SELECT * FROM empresas WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
}

// Exclui uma empresa do usuário
async function excluir(id, usuarioId) {
  const resultado = await db.executar(
    'DELETE FROM empresas WHERE id = ? AND usuario_id = ?',
    [id, usuarioId]
  );
  return resultado.alteracoes > 0;
}

module.exports = { criar, listarPorUsuario, buscarPorId, excluir };
