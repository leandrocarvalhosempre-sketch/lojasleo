// Middleware de permissões: limita a rota a certos perfis.
// Use SEMPRE depois do "autenticar". Exemplo:
//   router.get('/', autenticar, exigirPerfil('admin'), controller.listar);
const ErroHttp = require('../utils/erroHttp');

function exigirPerfil(...perfisPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !perfisPermitidos.includes(req.usuario.perfil)) {
      return next(new ErroHttp(403, 'Você não tem permissão para isso'));
    }
    next();
  };
}

module.exports = { exigirPerfil };
