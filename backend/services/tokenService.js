// Cuida do token JWT de login.
// O token é um "crachá" assinado: o servidor consegue provar que foi ele quem emitiu.
const jwt = require('jsonwebtoken');
const config = require('../config');

// Cria o token com o id e o perfil do usuário dentro
function gerar(usuario) {
  return jwt.sign(
    { id: usuario.id, perfil: usuario.perfil },
    config.jwtSegredo,
    { expiresIn: config.jwtExpiracao }
  );
}

// Confere a assinatura e a validade. Se inválido, lança erro.
function verificar(token) {
  return jwt.verify(token, config.jwtSegredo);
}

module.exports = { gerar, verificar };
