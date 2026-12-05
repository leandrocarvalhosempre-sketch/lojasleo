// Regras de negócio das mensagens do "Fale conosco".
const ErroHttp = require('../utils/erroHttp');
const { validarMensagem } = require('../utils/validacao');
const mensagemModel = require('../models/mensagemModel');

// Monta a mensagem como o frontend vai receber
function formatar(m) {
  return {
    id: m.id,
    nome: m.nome,
    email: m.email,
    assunto: m.assunto,
    texto: m.texto,
    lida: m.lida === 1,
    criado_em: m.criado_em,
  };
}

// Recebe a mensagem de um cliente/visitante
async function enviar(dados) {
  const erro = validarMensagem(dados);
  if (erro) throw new ErroHttp(400, erro);

  await mensagemModel.criar({
    nome: dados.nome.trim(),
    email: dados.email.trim().toLowerCase(),
    assunto: typeof dados.assunto === 'string' ? dados.assunto.trim() : null,
    texto: dados.texto.trim(),
  });
}

// Lista para o admin
async function listar() {
  return (await mensagemModel.listar()).map(formatar);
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

// Exclui uma mensagem
async function excluir(id) {
  if (!(await mensagemModel.excluir(id))) {
    throw new ErroHttp(404, 'Mensagem não encontrada');
  }
}

module.exports = { enviar, listar, marcarLida, excluir };
