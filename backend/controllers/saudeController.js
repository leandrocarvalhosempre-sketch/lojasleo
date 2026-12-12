// Controller de saúde: responde se o servidor e o banco estão funcionando.
// Controller recebe a requisição, chama os models e devolve a resposta.
const usuarioModel = require('../models/usuarioModel');
const produtoModel = require('../models/produtoModel');

// GET /api/saude
function saude(req, res) {
  res.json({
    sucesso: true,
    mensagem: 'LojasLeo está funcionando!',
  });
}

// GET /api/saude/banco -> prova que o banco responde
async function banco(req, res, next) {
  try {
    const usuarios = await usuarioModel.listar();
    const produtos = await produtoModel.contar();

    res.json({
      sucesso: true,
      mensagem: 'Banco de dados conectado!',
      totais: { usuarios: usuarios.length, produtos: produtos.total },
    });
  } catch (erro) {
    // Passa o erro para o middleware tratarErros
    next(erro);
  }
}

module.exports = { saude, banco };
