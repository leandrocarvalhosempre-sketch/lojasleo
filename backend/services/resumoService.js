// Junta os números que aparecem na tela "Resumo" do painel do admin.
const produtoModel = require('../models/produtoModel');
const usuarioModel = require('../models/usuarioModel');
const mensagemModel = require('../models/mensagemModel');
const pedidoService = require('./pedidoService');

async function obter() {
  return {
    produtos: await produtoModel.contar(),
    clientes: await usuarioModel.contarPorPerfil('usuario'),
    mensagens: await mensagemModel.contar(),
    pedidos: await pedidoService.contarPendentes(),
  };
}

module.exports = { obter };
