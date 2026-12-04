// Controller de usuários (área administrativa).
const usuarioModel = require('../models/usuarioModel');

// GET /api/usuarios (somente admin): lista todos os usuários
async function listar(req, res, next) {
  try {
    const usuarios = await usuarioModel.listar();
    res.json({ sucesso: true, usuarios });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { listar };
