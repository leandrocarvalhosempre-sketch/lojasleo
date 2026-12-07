// Regras de negócio da autenticação: cadastro, login e recuperação de senha.
// (A confirmação de e-mail fica em verificacaoEmailService.js.)
const config = require('../config');
const logger = require('../utils/logger');
const ErroHttp = require('../utils/erroHttp');
const usuarioPublico = require('../utils/usuarioPublico');
const { gerarToken, hashDoToken } = require('../utils/token');
const { validarCadastro, validarSenha } = require('../utils/validacao');
const usuarioModel = require('../models/usuarioModel');
const recuperacaoModel = require('../models/recuperacaoModel');
const senhaService = require('./senhaService');
const tokenService = require('./tokenService');
const verificacaoEmailService = require('./verificacaoEmailService');

// Padroniza o e-mail: sem espaços e em minúsculas
function normalizarEmail(email) {
  return String(email || '').trim().toLowerCase();
}

// Cadastra um cliente. O cadastro público SEMPRE cria o perfil 'usuario':
// administrador só existe pela configuração do .env (adminService.js).
// A conta nasce NÃO confirmada: o cliente só entra depois de clicar no link do e-mail.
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
    emailVerificado: false,
  });

  const usuario = await usuarioModel.buscarPorId(id);
  const envio = await verificacaoEmailService.enviarLink(usuario);

  return {
    usuario: usuarioPublico(usuario),
    emailEnviado: envio.enviado,
    tokenDesenvolvimento: envio.tokenDesenvolvimento,
  };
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

  // Só avisamos que falta confirmar DEPOIS de a senha estar certa
  if (usuario.email_verificado !== 1) {
    throw new ErroHttp(
      403,
      'Confirme seu e-mail antes de entrar. Procure a mensagem de confirmação na sua caixa de entrada (e no spam).',
      'EMAIL_NAO_VERIFICADO'
    );
  }

  return { usuario: usuarioPublico(usuario), token: tokenService.gerar(usuario) };
}

// Pede a recuperação de senha. Devolve o token só se o e-mail existir;
// o controller decide o que mostrar (nunca revelar se o e-mail existe).
async function solicitarRecuperacao(email) {
  const usuario = await usuarioModel.buscarPorEmail(normalizarEmail(email));
  if (!usuario) return null;

  // Cancela pedidos anteriores e cria um novo
  await recuperacaoModel.invalidarDoUsuario(usuario.id);

  const token = gerarToken();
  const expiraEm = new Date(
    Date.now() + config.recuperacaoMinutos * 60 * 1000
  ).toISOString();

  await recuperacaoModel.criar({
    usuarioId: usuario.id,
    tokenHash: hashDoToken(token),
    expiraEm,
  });

  // Ainda não enviamos este e-mail: em desenvolvimento o token aparece no log.
  logger.info(`Recuperação de senha para ${usuario.email}: token ${token}`);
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
