// Regras da confirmação de e-mail: criar o link, enviar, confirmar e reenviar.
const config = require('../config');
const configEmail = require('../config/email');
const logger = require('../utils/logger');
const ErroHttp = require('../utils/erroHttp');
const { gerarToken, hashDoToken } = require('../utils/token');
const usuarioModel = require('../models/usuarioModel');
const verificacaoModel = require('../models/verificacaoModel');
const emailService = require('./emailService');

// Só em desenvolvimento E sem SMTP devolvemos o token na resposta, para o link
// poder ser testado na tela. Com e-mail configurado, o token NUNCA sai do servidor.
function tokenParaDesenvolvimento(token) {
  return config.ambiente === 'desenvolvimento' && !configEmail.configurado ? token : undefined;
}

// Cria um link novo para o usuário (cancelando os antigos) e tenta enviar por e-mail.
// Devolve { enviado, tokenDesenvolvimento }.
async function enviarLink(usuario) {
  await verificacaoModel.invalidarDoUsuario(usuario.id);

  const token = gerarToken();
  const expiraEm = new Date(Date.now() + config.verificacaoHoras * 60 * 60 * 1000).toISOString();
  await verificacaoModel.criar({ usuarioId: usuario.id, tokenHash: hashDoToken(token), expiraEm });

  const link = `${config.urlSite}/html/verificar-email.html?token=${token}`;
  let enviado = false;
  try {
    enviado = (await emailService.enviarVerificacao({ nome: usuario.nome, email: usuario.email, link })).enviado;
  } catch (erro) {
    // Falha no servidor de e-mail não pode derrubar o cadastro: o cliente pode pedir reenvio
    logger.erro(`Falha ao enviar e-mail de confirmação: ${erro.message}`);
  }
  return { enviado, tokenDesenvolvimento: tokenParaDesenvolvimento(token) };
}

// Confirma o e-mail usando o token que veio no link
async function confirmar(token) {
  const pedido = typeof token === 'string' ? await verificacaoModel.buscarPendente(hashDoToken(token)) : null;

  if (!pedido || new Date(pedido.expira_em) < new Date()) {
    throw new ErroHttp(400, 'Link inválido ou expirado. Peça um novo e-mail de confirmação na tela de login.');
  }

  await usuarioModel.marcarEmailVerificado(pedido.usuario_id);
  await verificacaoModel.marcarUsado(pedido.id);
}

// Reenvia o e-mail. Para não revelar quais e-mails existem, só age se a conta
// existir e ainda não estiver confirmada; quem chama responde sempre a mesma coisa.
async function reenviar(email) {
  const usuario = await usuarioModel.buscarPorEmail(String(email || '').trim().toLowerCase());
  if (!usuario || usuario.email_verificado === 1) return {};
  return enviarLink(usuario);
}

module.exports = { enviarLink, confirmar, reenviar };
