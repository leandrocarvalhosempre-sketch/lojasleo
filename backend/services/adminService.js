// Garante que a conta do administrador exista.
// Roda toda vez que o servidor liga, usando ADMIN_EMAIL e ADMIN_SENHA do .env.
// É a ÚNICA forma de existir um admin: o cadastro público nunca cria um.
const config = require('../config');
const logger = require('../utils/logger');
const { emailValido, validarSenha } = require('../utils/validacao');
const usuarioModel = require('../models/usuarioModel');
const senhaService = require('./senhaService');

async function garantirAdmin() {
  // Sem configuração: avisa e segue (a loja funciona, mas sem painel admin)
  if (!config.adminEmail || !config.adminSenha) {
    logger.erro('ADMIN_EMAIL e ADMIN_SENHA não definidos no .env: não há administrador.');
    return;
  }

  if (!emailValido(config.adminEmail)) {
    throw new Error('ADMIN_EMAIL no .env não é um e-mail válido.');
  }

  const existente = await usuarioModel.buscarPorEmail(config.adminEmail);

  // Já existe: só garante que o perfil é admin (não mexe na senha)
  if (existente) {
    if (existente.perfil !== 'admin') {
      await usuarioModel.atualizarPerfil(existente.id, 'admin');
      logger.info('Usuário existente promovido a administrador.');
    }
    // O admin é definido por você no .env: não precisa confirmar e-mail
    if (existente.email_verificado !== 1) await usuarioModel.marcarEmailVerificado(existente.id);
    return;
  }

  // Não existe: valida a senha e cria a conta
  const erroSenha = validarSenha(config.adminSenha);
  if (erroSenha) throw new Error('ADMIN_SENHA no .env: ' + erroSenha);

  await usuarioModel.criar({
    nome: config.adminNome,
    email: config.adminEmail,
    senhaHash: await senhaService.gerarHash(config.adminSenha),
    perfil: 'admin',
    emailVerificado: true,
  });
  logger.info('Conta do administrador criada.');
}

module.exports = { garantirAdmin };
