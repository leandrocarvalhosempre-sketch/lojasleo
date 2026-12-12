// esqueci-senha.js - pede o link de nova senha. A resposta é sempre a mesma,
// exista o e-mail ou não (assim ninguém descobre quem tem conta).
// Depende de api.js.

const formEsqueci = document.getElementById('form-esqueci');
const alertaEsqueci = document.getElementById('alerta');
const botaoEnviar = document.getElementById('btn-enviar');

formEsqueci.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  botaoEnviar.disabled = true;

  try {
    const resposta = await api('POST', '/auth/esqueci-senha', {
      email: document.getElementById('email').value,
    });
    alertaEsqueci.textContent = resposta.mensagem;
    alertaEsqueci.className = 'alert alert-success';

    // Só em desenvolvimento e sem e-mail configurado: link direto para testar
    if (resposta.tokenDesenvolvimento) {
      document.getElementById('link-dev').href =
        '/html/redefinir-senha.html?token=' + resposta.tokenDesenvolvimento;
      document.getElementById('area-dev').hidden = false;
    }
  } catch (erro) {
    alertaEsqueci.textContent = erro.message;
    alertaEsqueci.className = 'alert alert-danger';
  } finally {
    botaoEnviar.disabled = false;
  }
});
