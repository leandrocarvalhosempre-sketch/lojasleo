// Regras de negócio da autenticação: cadastro, login e recuperação de senha.
// O controller chama estas funções; elas usam os models e outros services.
const crypto = require('crypto');
const config = require('../config');
const logger = require('../utils/logger');
const ErroHttp = require('../utils/erroHttp');
const usuarioPublico = require('../utils/usuarioPublico');
const { validarCadastro, validarSenha } = require('../utils/validacao');
const usuarioModel = require('../models/usuarioModel');
const recuperacaoModel = require('../models/recuperacaoModel');
const senhaService = require('./senhaService');
const tokenService = require('./tokenService');

// Padroniza o e-mail: sem espaços e em minúsculas
function normalizarEmail(email) {
  return String(email || '').trim().toLowerCase();
}

// Transforma o token de recuperação em hash (SHA-256) para guardar no banco
function hashDoToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Cadastra um cliente. O cadastro público SEMPRE cria o perfil 'usuario':
// administrador só existe pela configuração do .env (adminService.js).
async function cadastrar(dados) {
  // Normaliza o e-mail ANTES de validar (tira espaços e põe em minúsculas)
  const email = normalizarEmail(dados.email);

  const erro = validarCadastro({ ...dados, email });
  if (erro) throw new ErroHttp(400, erro);

  if (await usuarioModel.buscarPorEmail(email)) {
    throw new ErroHttp(409, 'Este e-mail já está cadastrado');
  }

  const id = await usuarioModel.criar({
    nome: dados.nome.trim(),
    email,
    senhaHash: await senhaService.gerarHash(dados.senha),
    perfil: 'usuario',
  });

  const usuario = await usuarioModel.buscarPorId(id);
  return { usuario: usuarioPublico(usuario), token: tokenService.gerar(usuario) };
}

// Faz login. A mensagem de erro é a mesma para e-mail ou senha errados,
// assim ninguém descobre quais e-mails existem no sistema.
async function entrar({ email, senha }) {
  const usuario = await usuarioModel.buscarPorEmail(normalizarEmail(email));
  const senhaOk =
    usuario && typeof senha === 'string'
      ? await senhaService.conferir(senha, usuario.senha_hash)
      : false;

  if (!senhaOk) throw new ErroHttp(401, 'E-mail ou senha incorretos');

  return { usuario: usuarioPublico(usuario), token: tokenService.gerar(usuario) };
}

// Pede a recuperação de senha. Devolve o token só se o e-mail existir;
// o controller decide o que mostrar (nunca revelar se o e-mail existe).
async function solicitarRecuperacao(email) {
  const usuario = await usuarioModel.buscarPorEmail(normalizarEmail(email));
  if (!usuario) return null;

  // Cancela pedidos anteriores e cria um novo
  await recuperacaoModel.invalidarDoUsuario(usuario.id);

  const token = crypto.randomBytes(32).toString('hex');
  const expiraEm = new Date(
    Date.now() + config.recuperacaoMinutos * 60 * 1000
  ).toISOString();

  await recuperacaoModel.criar({
    usuarioId: usuario.id,
    tokenHash: hashDoToken(token),
    expiraEm,
  });

  // Ainda não enviamos e-mail: em desenvolvimento o token aparece no log.
  // Futuramente um emailService.js enviará o link para o usuário.
  if (config.ambiente === 'desenvolvimento') {
    logger.info(`Recuperação de senha para ${usuario.email}: token ${token}`);
  }
  return token;
}

// Define a nova senha usando o token recebido
async function redefinirSenha({ token, novaSenha }) {
  const erro = validarSenha(novaSenha);
  if (erro) throw new ErroHttp(400, erro);

  const pedido =
    typeof token === 'string'
      ? await recuperacaoModel.buscarPendente(hashDoToken(token))
      : null;

  if (!pedido || new Date(pedido.expira_em) < new Date()) {
    throw new ErroHttp(400, 'Token inválido ou expirado');
  }

  await usuarioModel.atualizarSenha(
    pedido.usuario_id,
    await senhaService.gerarHash(novaSenha)
  );
  await recuperacaoModel.marcarUsado(pedido.id);
}

module.exports = { cadastrar, entrar, solicitarRecuperacao, redefinirSenha };
