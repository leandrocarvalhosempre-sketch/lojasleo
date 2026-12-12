// Controller de autenticação: recebe a requisição, chama o service e responde.
// Aqui NÃO ficam regras de negócio (elas estão em services/).
const authService = require('../services/authService');
const verificacaoEmailService = require('../services/verificacaoEmailService');

// POST /api/auth/cadastro
async function cadastrar(req, res, next) {
  try {
    const { usuario, emailEnviado, tokenDesenvolvimento } = await authService.cadastrar(req.body);
    res.status(201).json({
      sucesso: true,
      mensagem: emailEnviado
        ? 'Cadastro realizado! Enviamos o e-mail de confirmação.'
        : 'Cadastro realizado, mas não foi possível enviar o e-mail de confirmação. Tente reenviar pela tela de login; se o problema continuar, contate a loja.',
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
      mensagem: 'Se existir uma conta aguardando confirmação, uma nova tentativa de envio foi feita. Se o e-mail não chegar, contate o suporte da loja.',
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

// POST /api/auth/esqueci-senha   corpo: { "email": "..." }
async function esqueciSenha(req, res, next) {
  try {
    const { tokenDesenvolvimento } = await authService.solicitarRecuperacao(req.body.email);
    res.json({
      sucesso: true,
      // Mesma mensagem exista o e-mail ou não (segurança)
      mensagem: 'Se o e-mail estiver cadastrado, enviamos as instruções para criar uma nova senha.',
      tokenDesenvolvimento, // só aparece em desenvolvimento e sem SMTP configurado
    });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/redefinir-senha   corpo: { "token": "...", "novaSenha": "..." }
async function redefinirSenha(req, res, next) {
  try {
    await authService.redefinirSenha(req.body);
    res.json({ sucesso: true, mensagem: 'Senha alterada com sucesso. Agora você já pode entrar.' });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/auth/perfil (logado): devolve quem está logado
function perfil(req, res) {
  res.json({ sucesso: true, usuario: req.usuario });
}

// PATCH /api/auth/perfil (logado)   corpo: { "nome": "..." }
async function atualizarPerfil(req, res, next) {
  try {
    const usuario = await authService.alterarNome(req.usuario.id, req.body.nome);
    res.json({ sucesso: true, mensagem: 'Nome atualizado', usuario });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/auth/alterar-senha (logado)   corpo: { "senhaAtual": "...", "novaSenha": "..." }
async function alterarSenha(req, res, next) {
  try {
    await authService.alterarSenha(req.usuario.id, req.body);
    res.json({ sucesso: true, mensagem: 'Senha alterada com sucesso' });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/auth/conta (logado)   corpo: { "senha": "..." }
async function excluirConta(req, res, next) {
  try {
    await authService.excluirConta(req.usuario.id, req.body.senha);
    res.json({ sucesso: true, mensagem: 'Conta excluída' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  cadastrar,
  verificarEmail,
  reenviarVerificacao,
  login,
  esqueciSenha,
  redefinirSenha,
  perfil,
  atualizarPerfil,
  alterarSenha,
  excluirConta,
};
