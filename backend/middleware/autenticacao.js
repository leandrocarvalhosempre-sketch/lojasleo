// Middleware que protege rotas: só deixa passar quem enviou um token válido.
// O token vem no cabeçalho:  Authorization: Bearer <token>
const ErroHttp = require('../utils/erroHttp');
const usuarioPublico = require('../utils/usuarioPublico');
const tokenService = require('../services/tokenService');
const usuarioModel = require('../models/usuarioModel');

async function autenticar(req, res, next) {
  try {
    const [tipo, token] = (req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new ErroHttp(401, 'Faça login para continuar');
    }

    let dadosDoToken;
    try {
      dadosDoToken = tokenService.verificar(token);
    } catch (e) {
      throw new ErroHttp(401, 'Sessão inválida ou expirada');
    }

    // Busca o usuário no banco: se foi excluído ou mudou de perfil, vale o banco
    const usuario = await usuarioModel.buscarPorId(dadosDoToken.id);
    if (!usuario || usuario.perfil === 'excluido') throw new ErroHttp(401, 'Sessão inválida ou expirada');

    // Deixa o usuário disponível para os próximos passos da requisição
    req.usuario = usuarioPublico(usuario);
    next();
  } catch (erro) {
    next(erro);
  }
}

module.exports = { autenticar };
