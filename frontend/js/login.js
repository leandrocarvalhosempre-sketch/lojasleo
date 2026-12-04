// login.js - lógica da tela de login (única para todos).
// Quem entra com a conta de admin vai para o painel; os demais, para a loja.
// Depende de api.js e sessao.js.

const formulario = document.getElementById('form-login');
const alerta = document.getElementById('alerta');

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // impede a página de recarregar
  alerta.classList.add('d-none');

  try {
    const { token, usuario } = await api('POST', '/auth/login', {
      email: document.getElementById('email').value,
      senha: document.getElementById('senha').value,
    });

    salvarSessao(token, usuario);

    // O servidor diz o perfil: admin vai para o painel, cliente para a loja
    window.location.href =
      usuario.perfil === 'admin' ? '/html/admin-produtos.html' : '/html/loja.html';
  } catch (erro) {
    alerta.textContent = erro.message;
    alerta.classList.remove('d-none');
  }
});
