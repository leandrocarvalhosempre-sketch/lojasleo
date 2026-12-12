// Regras de negócio das mensagens: conversa entre o cliente e a loja, tudo dentro do site.
const ErroHttp = require('../utils/erroHttp');
const { validarMensagem, validarTextoResposta } = require('../utils/validacao');
const mensagemModel = require('../models/mensagemModel');
const respostaModel = require('../models/respostaModel');
const avisoService = require('./avisoService');

// Monta uma resposta como o frontend vai receber
function formatarResposta(r) {
  return {
    id: r.id,
    autor: r.autor,
    texto: r.texto,
    nova: r.autor === 'admin' && r.vista === 0, // resposta da loja que o cliente ainda não viu
    criado_em: r.criado_em,
  };
}

// Monta uma mensagem (com a conversa dela) como o frontend vai receber
function formatar(m, respostas) {
  return {
    id: m.id,
    nome: m.nome,
    email: m.email,
    assunto: m.assunto,
    texto: m.texto,
    lida: m.lida === 1,
    // Mensagens antigas (de antes das conversas) não têm conta ligada
    tem_conta: m.usuario_id !== null && m.usuario_id !== undefined,
    criado_em: m.criado_em,
    respostas: respostas.map(formatarResposta),
  };
}

// Anexa as respostas a cada mensagem (uma consulta só para todas)
async function comRespostas(mensagens) {
  const todas = await respostaModel.listarPorMensagens(mensagens.map((m) => m.id));
  const grupos = {};
  for (const resposta of todas) {
    if (!grupos[resposta.mensagem_id]) grupos[resposta.mensagem_id] = [];
    grupos[resposta.mensagem_id].push(resposta);
  }
  return mensagens.map((m) => formatar(m, grupos[m.id] || []));
}

// Cliente logado envia uma mensagem nova (nome e e-mail vêm da conta dele)
async function enviar(usuario, dados) {
  const erro = validarMensagem({
    nome: usuario.nome,
    email: usuario.email,
    assunto: dados.assunto,
    texto: dados.texto,
  });
  if (erro) throw new ErroHttp(400, erro);

  await mensagemModel.criar({
    usuarioId: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    assunto: typeof dados.assunto === 'string' ? dados.assunto.trim() : null,
    texto: dados.texto.trim(),
  });
  await avisoService.mensagemParaAdmin({ nome: usuario.nome, assunto: dados.assunto });
}

// ---------- Admin ----------

async function listarAdmin() {
  return comRespostas(await mensagemModel.listar());
}

// A loja responde. A conversa passa a contar como "lida" (já foi atendida).
async function responderComoAdmin(mensagemId, texto) {
  const erro = validarTextoResposta(texto);
  if (erro) throw new ErroHttp(400, erro);

  const mensagem = await mensagemModel.buscarPorId(mensagemId);
  if (!mensagem) throw new ErroHttp(404, 'Mensagem não encontrada');
  if (mensagem.usuario_id === null || mensagem.usuario_id === undefined) {
    throw new ErroHttp(400, 'Esta mensagem é antiga e não está ligada a uma conta de cliente');
  }

  await respostaModel.criar({ mensagemId, autor: 'admin', texto: texto.trim() });
  await mensagemModel.marcarLida(mensagemId, true);
  await avisoService.respostaParaCliente({ nome: mensagem.nome, email: mensagem.email });
}

// Marca como lida/não lida
async function marcarLida(id, lida) {
  if (typeof lida !== 'boolean') {
    throw new ErroHttp(400, 'Informe lida: true ou false');
  }
  if (!(await mensagemModel.marcarLida(id, lida))) {
    throw new ErroHttp(404, 'Mensagem não encontrada');
  }
}

// Exclui uma mensagem (e a conversa dela)
async function excluir(id) {
  if (!(await mensagemModel.excluir(id))) {
    throw new ErroHttp(404, 'Mensagem não encontrada');
  }
}

// ---------- Cliente ----------

// Conversas do cliente logado
async function listarDoCliente(usuarioId) {
  return comRespostas(await mensagemModel.listarPorUsuario(usuarioId));
}

// O cliente continua uma conversa SUA. Volta a aparecer como "nova" para o admin.
async function responderComoCliente(usuarioId, mensagemId, texto) {
  const erro = validarTextoResposta(texto);
  if (erro) throw new ErroHttp(400, erro);

  const mensagem = await mensagemModel.buscarPorId(mensagemId);
  // Mensagem de outro cliente = "não encontrada" (não revela que existe)
  if (!mensagem || mensagem.usuario_id !== usuarioId) {
    throw new ErroHttp(404, 'Mensagem não encontrada');
  }

  await respostaModel.criar({ mensagemId, autor: 'cliente', texto: texto.trim() });
  await mensagemModel.marcarLida(mensagemId, false);
  await avisoService.mensagemParaAdmin({ nome: mensagem.nome, assunto: mensagem.assunto });
}

// Quantas respostas da loja o cliente ainda não viu (para o aviso no menu)
function contarNovasDoCliente(usuarioId) {
  return respostaModel.contarNaoVistasDoUsuario(usuarioId);
}

// Cliente abriu "Minhas mensagens": as respostas passam a contar como vistas
function marcarVistasDoCliente(usuarioId) {
  return respostaModel.marcarVistasDoUsuario(usuarioId);
}

module.exports = {
  enviar,
  listarAdmin,
  responderComoAdmin,
  marcarLida,
  excluir,
  listarDoCliente,
  responderComoCliente,
  contarNovasDoCliente,
  marcarVistasDoCliente,
};
