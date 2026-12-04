// Model de usuários: só funções que mexem na tabela "usuarios".
// Nenhuma regra de negócio aqui (ex: validar senha fica no controller/service).
const db = require('../database/database');

// Cria um usuário e devolve o id dele
async function criar({ nome, email, senhaHash, perfil = 'usuario' }) {
  const resultado = await db.executar(
    'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
    [nome, email, senhaHash, perfil]
  );
  return resultado.id;
}

// Busca pelo e-mail (usado no login)
function buscarPorEmail(email) {
  return db.buscarUm('SELECT * FROM usuarios WHERE email = ?', [email]);
}

// Busca pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM usuarios WHERE id = ?', [id]);
}

// Lista todos (sem trazer o hash da senha)
function listar() {
  return db.buscarTodos(
    'SELECT id, nome, email, perfil, criado_em FROM usuarios ORDER BY nome'
  );
}

module.exports = { criar, buscarPorEmail, buscarPorId, listar };
