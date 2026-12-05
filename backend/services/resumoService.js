// Junta os números que aparecem na tela "Resumo" do painel do admin.
const produtoModel = require('../models/produtoModel');
const usuarioModel = require('../models/usuarioModel');
const mensagemModel = require('../models/mensagemModel');

async function obter() {
  return {
    produtos: await produtoModel.contar(),
    clientes: await usuarioModel.contarPorPerfil('usuario'),
    mensagens: await mensagemModel.contar(),
  };
}

module.exports = { obter };
