// Controller de autenticação: recebe a requisição, chama o service e responde.
// Aqui NÃO ficam regras de negócio (elas estão em services/authService.js).
const config = require('../config');
const authService = require('../services/authService');

// POST /api/auth/cadastro
async function cadastrar(req, res, next) {
  try {
    const { usuario, token } = await authService.cadastrar(req.body);
    res.status(201).json({
      sucesso: true,
      mensagem: 'Cadastro realizado com sucesso',
      usuario,
      token,
    });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { usuario, token } = await authService.entrar(req.body);
    res.json({ sucesso: true, mensagem: 'Login realizado', usuario, token });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/esqueci-senha
async function esqueciSenha(req, res, next) {
  try {
    const token = await authService.solicitarRecuperacao(req.body.email);

    const resposta = {
      sucesso: true,
      // Mesma mensagem exista o e-mail ou não (segurança)
      mensagem: 'Se o e-mail estiver cadastrado, enviaremos as instruções.',
    };

    // Só em desenvolvimento devolvemos o token, pois ainda não há envio de e-mail
    if (token && config.ambiente === 'desenvolvimento') {
      resposta.tokenDesenvolvimento = token;
    }
    res.json(resposta);
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/redefinir-senha
async function redefinirSenha(req, res, next) {
  try {
    await authService.redefinirSenha(req.body);
    res.json({ sucesso: true, mensagem: 'Senha alterada com sucesso' });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/auth/perfil (rota protegida): devolve quem está logado
function perfil(req, res) {
  res.json({ sucesso: true, usuario: req.usuario });
}

module.exports = { cadastrar, login, esqueciSenha, redefinirSenha, perfil };
