// verificar-email.js - confirma o e-mail usando o token que veio no link (?token=...).
// A confirmação é feita aqui, por um POST, e não só por abrir o link: assim programas
// que "pré-visualizam" links de e-mail não confirmam a conta sem o cliente querer.
// Depende de api.js.

const textoResultado = document.getElementById('resultado');

async function confirmarEmail() {
  const token = new URLSearchParams(window.location.search).get('token');

  try {
    const resposta = await api('POST', '/auth/verificar-email', { token });
    textoResultado.textContent = resposta.mensagem;
    textoResultado.className = 'mb-3 text-success';
  } catch (erro) {
    textoResultado.textContent = erro.message;
    textoResultado.className = 'mb-3 text-danger';
  }
  document.getElementById('botao-login').hidden = false;
}

document.addEventListener('DOMContentLoaded', confirmarEmail);
