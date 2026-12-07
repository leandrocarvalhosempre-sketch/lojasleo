// Controller de autenticação: recebe a requisição, chama o service e responde.
// Aqui NÃO ficam regras de negócio (elas estão em services/).
const config = require('../config');
const authService = require('../services/authService');
const verificacaoEmailService = require('../services/verificacaoEmailService');

// POST /api/auth/cadastro
async function cadastrar(req, res, next) {
  try {
    const { usuario, emailEnviado, tokenDesenvolvimento } = await authService.cadastrar(req.body);
    res.status(201).json({
      sucesso: true,
      mensagem: emailEnviado
        ? 'Cadastro realizado! Enviamos um e-mail para confirmar sua conta.'
        : 'Cadastro realizado! Confirme seu e-mail para poder entrar.',
      usuario,
      emailEnviado,
      tokenDesenvolvimento, // só aparece em desenvolvimento e sem SMTP configurado
    });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/verificar-email   corpo: { "token": "..." }
async function verificarEmail(req, res, next) {
  try {
    await verificacaoEmailService.confirmar(req.body.token);
    res.json({ sucesso: true, mensagem: 'E-mail confirmado! Agora você já pode entrar.' });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/reenviar-verificacao   corpo: { "email": "..." }
async function reenviarVerificacao(req, res, next) {
  try {
    const { tokenDesenvolvimento } = await verificacaoEmailService.reenviar(req.body.email);
    res.json({
      sucesso: true,
      // Mesma mensagem exista o e-mail ou não (segurança)
      mensagem: 'Se existir uma conta aguardando confirmação, enviamos um novo e-mail.',
      tokenDesenvolvimento,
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

    // Só em desenvolvimento devolvemos o token, pois ainda não há envio deste e-mail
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

module.exports = {
  cadastrar,
  verificarEmail,
  reenviarVerificacao,
  login,
  esqueciSenha,
  redefinirSenha,
  perfil,
};
