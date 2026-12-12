// Regras de negócio da autenticação: cadastro, login, recuperação de senha e conta do cliente.
// (A confirmação de e-mail fica em verificacaoEmailService.js.)
const config = require('../config');
const logger = require('../utils/logger');
const ErroHttp = require('../utils/erroHttp');
const usuarioPublico = require('../utils/usuarioPublico');
const { gerarToken, hashDoToken } = require('../utils/token');
const { tokenParaDesenvolvimento } = require('../utils/modoDev');
const { validarCadastro, validarSenha, validarNome } = require('../utils/validacao');
const usuarioModel = require('../models/usuarioModel');
const recuperacaoModel = require('../models/recuperacaoModel');
const senhaService = require('./senhaService');
const tokenService = require('./tokenService');
const emailService = require('./emailService');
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
    termosAceitosEm: new Date().toISOString(), // registro de que aceitou os termos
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

  if (!senhaOk || usuario.perfil === 'excluido') throw new ErroHttp(401, 'E-mail ou senha incorretos');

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

// Pede a recuperação de senha: cria o link e envia por e-mail.
// Quem chama responde sempre a mesma coisa (nunca revela se o e-mail existe).
async function solicitarRecuperacao(email) {
  const usuario = await usuarioModel.buscarPorEmail(normalizarEmail(email));
  if (!usuario || usuario.perfil === 'excluido') return {};

  // Cancela pedidos anteriores e cria um novo
  await recuperacaoModel.invalidarDoUsuario(usuario.id);

  const token = gerarToken();
  const expiraEm = new Date(Date.now() + config.recuperacaoMinutos * 60 * 1000).toISOString();
  await recuperacaoModel.criar({ usuarioId: usuario.id, tokenHash: hashDoToken(token), expiraEm });

  const link = `${config.urlSite}/html/redefinir-senha.html?token=${token}`;
  try {
    await emailService.enviarRecuperacao({ nome: usuario.nome, email: usuario.email, link });
  } catch (erro) {
    logger.erro(`Falha ao enviar e-mail de recuperação: ${erro.message}`);
  }
  return { tokenDesenvolvimento: tokenParaDesenvolvimento(token) };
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
    throw new ErroHttp(400, 'Link inválido ou expirado. Peça um novo na tela "Esqueci minha senha".');
  }

  await usuarioModel.atualizarSenha(pedido.usuario_id, await senhaService.gerarHash(novaSenha));
  // Quem recebeu o link no e-mail provou que é dono dele: já conta como confirmado
  await usuarioModel.marcarEmailVerificado(pedido.usuario_id);
  await recuperacaoModel.marcarUsado(pedido.id);
}

// ---------- Conta do cliente logado ----------

// Troca o nome. Devolve o usuário atualizado (para o navegador atualizar o menu).
async function alterarNome(usuarioId, nome) {
  const erro = validarNome(nome);
  if (erro) throw new ErroHttp(400, erro);

  await usuarioModel.atualizarNome(usuarioId, nome.trim());
  return usuarioPublico(await usuarioModel.buscarPorId(usuarioId));
}

// Troca a senha (exige a senha atual)
async function alterarSenha(usuarioId, { senhaAtual, novaSenha }) {
  const usuario = await usuarioModel.buscarPorId(usuarioId);
  if (typeof senhaAtual !== 'string' || !(await senhaService.conferir(senhaAtual, usuario.senha_hash))) {
    throw new ErroHttp(400, 'Senha atual incorreta');
  }
  const erro = validarSenha(novaSenha);
  if (erro) throw new ErroHttp(400, erro);

  await usuarioModel.atualizarSenha(usuarioId, await senhaService.gerarHash(novaSenha));
}

// Exclui a conta: apaga os dados pessoais (os pedidos antigos ficam, sem ligação com a pessoa)
async function excluirConta(usuarioId, senha) {
  const usuario = await usuarioModel.buscarPorId(usuarioId);
  if (usuario.perfil === 'admin') {
    throw new ErroHttp(400, 'A conta de administrador não pode ser excluída por aqui');
  }
  if (typeof senha !== 'string' || !(await senhaService.conferir(senha, usuario.senha_hash))) {
    throw new ErroHttp(400, 'Senha incorreta');
  }

  await usuarioModel.anonimizar(usuarioId, {
    email: `excluida-${usuarioId}@lojasleo.invalid`,
    senhaHash: await senhaService.gerarHash(gerarToken()), // senha aleatória: ninguém entra mais
  });
}

module.exports = {
  cadastrar,
  entrar,
  solicitarRecuperacao,
  redefinirSenha,
  alterarNome,
  alterarSenha,
  excluirConta,
};
