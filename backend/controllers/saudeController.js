// Controller de saúde: responde se o servidor e o banco estão funcionando.
// Controller recebe a requisição, chama os models e devolve a resposta.
const usuarioModel = require('../models/usuarioModel');
const agenteModel = require('../models/agenteModel');
const config = require('../config');

// GET /api/saude
function saude(req, res) {
  res.json({
    sucesso: true,
    mensagem: 'LeoAgents AI está funcionando!',
    uploadsDiretos: Boolean(process.env.VERCEL || config.blobToken),
  });
}

// GET /api/saude/banco -> prova que o banco responde
async function banco(req, res, next) {
  try {
    const usuarios = await usuarioModel.listar();
    const agentes = await agenteModel.listar();

    res.json({
      sucesso: true,
      mensagem: 'Banco de dados conectado!',
      totais: { usuarios: usuarios.length, agentes: agentes.length },
    });
  } catch (erro) {
    // Passa o erro para o middleware tratarErros
    next(erro);
  }
}

module.exports = { saude, banco };
