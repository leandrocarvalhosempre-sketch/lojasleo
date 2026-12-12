// Model de usuários: só funções que mexem na tabela "usuarios".
// Nenhuma regra de negócio aqui (ex: validar senha fica no service).
const db = require('../database/database');

// Cria um usuário e devolve o id dele
async function criar({ nome, email, senhaHash, perfil = 'usuario', emailVerificado = false, termosAceitosEm = null }) {
  const resultado = await db.executar(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil, email_verificado, termos_aceitos_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [nome, email, senhaHash, perfil, emailVerificado ? 1 : 0, termosAceitosEm]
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

// Conta quantos usuários têm determinado perfil (ex: 'usuario' = clientes)
async function contarPorPerfil(perfil) {
  const linha = await db.buscarUm(
    'SELECT COUNT(*) AS total FROM usuarios WHERE perfil = ?',
    [perfil]
  );
  return Number(linha.total);
}

// Troca o hash da senha de um usuário
async function atualizarSenha(id, senhaHash) {
  await db.executar('UPDATE usuarios SET senha_hash = ? WHERE id = ?', [
    senhaHash,
    id,
  ]);
}

// Marca o e-mail do usuário como confirmado
async function marcarEmailVerificado(id) {
  await db.executar('UPDATE usuarios SET email_verificado = 1 WHERE id = ?', [id]);
}

// Troca o nome de um usuário
async function atualizarNome(id, nome) {
  await db.executar('UPDATE usuarios SET nome = ? WHERE id = ?', [nome, id]);
}

// "Exclui" a conta: apaga os dados pessoais mas mantém a linha (os pedidos antigos
// precisam continuar existindo). O perfil 'excluido' impede qualquer acesso.
async function anonimizar(id, { email, senhaHash }) {
  await db.executar(
    `UPDATE usuarios
     SET nome = 'Conta excluída', email = ?, senha_hash = ?, perfil = 'excluido', email_verificado = 0
     WHERE id = ?`,
    [email, senhaHash, id]
  );
}

// Conta os clientes cadastrados desde uma data ("AAAA-MM-DD HH:MM:SS", UTC)
async function contarDesde(dataSql) {
  const linha = await db.buscarUm(
    "SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'usuario' AND criado_em >= ?",
    [dataSql]
  );
  return Number(linha.total);
}

// Troca o perfil de um usuário ('admin' ou 'usuario')
async function atualizarPerfil(id, perfil) {
  await db.executar('UPDATE usuarios SET perfil = ? WHERE id = ?', [perfil, id]);
}

module.exports = {
  criar,
  buscarPorEmail,
  buscarPorId,
  listar,
  contarPorPerfil,
  atualizarSenha,
  atualizarPerfil,
  marcarEmailVerificado,
  atualizarNome,
  anonimizar,
  contarDesde,
};
