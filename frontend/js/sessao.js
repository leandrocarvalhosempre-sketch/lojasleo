// sessao.js - única responsabilidade: guardar e consultar o login no navegador.
// Depende de api.js (precisa vir DEPOIS dele no HTML).

const CHAVE_USUARIO = 'leoagents_usuario';

// Guarda token e dados do usuário depois de logar
function salvarSessao(token, usuario) {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

// Apaga o login (sair)
function limparSessao() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
}

// Devolve o usuário logado ou null
function usuarioLogado() {
  try {
    const texto = localStorage.getItem(CHAVE_USUARIO);
    return texto && localStorage.getItem(CHAVE_TOKEN) ? JSON.parse(texto) : null;
  } catch (erro) {
    return null;
  }
}

// Faz logout e volta para a loja
function sair() {
  limparSessao();
  window.location.href = '/html/loja.html';
}

// Protege páginas de admin: confere no SERVIDOR se o token ainda vale
// e se o perfil é admin. Se não for, manda para o login do admin.
async function exigirAdmin() {
  try {
    const { usuario } = await api('GET', '/auth/perfil');
    if (usuario.perfil !== 'admin') throw new Error('Sem permissão');
    return usuario;
  } catch (erro) {
    limparSessao();
    window.location.href = '/html/admin-login.html';
    return null;
  }
}
