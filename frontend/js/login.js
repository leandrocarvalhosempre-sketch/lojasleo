// login.js - lógica das páginas de login (cliente e admin).
// O mesmo arquivo serve as duas: o <form> diz a área em data-area="cliente" ou "admin".
// Depende de api.js e sessao.js.

const formulario = document.getElementById('form-login');
const areaAdmin = formulario.dataset.area === 'admin';
const alerta = document.getElementById('alerta');

// Mostra uma mensagem de erro na tela
function mostrarErro(mensagem) {
  alerta.textContent = mensagem;
  alerta.classList.remove('d-none');
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // impede a página de recarregar
  alerta.classList.add('d-none');

  try {
    const { token, usuario } = await api('POST', '/auth/login', {
      email: document.getElementById('email').value,
      senha: document.getElementById('senha').value,
    });

    // Na área do admin só entra quem tem perfil admin
    if (areaAdmin && usuario.perfil !== 'admin') {
      throw new Error('Esta área é só para administradores');
    }

    salvarSessao(token, usuario);
    window.location.href = areaAdmin
      ? '/html/admin-produtos.html'
      : '/html/loja.html';
  } catch (erro) {
    mostrarErro(erro.message);
  }
});
