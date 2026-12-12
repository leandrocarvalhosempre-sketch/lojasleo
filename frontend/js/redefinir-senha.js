// redefinir-senha.js - cria a nova senha usando o token que veio no link (?token=...).
// Depende de api.js.

const formRedefinir = document.getElementById('form-redefinir');
const alertaRedefinir = document.getElementById('alerta');

function mostrarAlerta(mensagem, tipo) {
  alertaRedefinir.textContent = mensagem;
  alertaRedefinir.className = 'alert alert-' + tipo;
}

formRedefinir.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const senha = document.getElementById('senha').value;
  if (senha !== document.getElementById('senha2').value) {
    mostrarAlerta('As senhas não são iguais', 'danger');
    return;
  }

  try {
    const token = new URLSearchParams(window.location.search).get('token');
    const resposta = await api('POST', '/auth/redefinir-senha', { token, novaSenha: senha });
    mostrarAlerta(resposta.mensagem, 'success');
    formRedefinir.hidden = true;
    document.getElementById('botao-login').hidden = false;
  } catch (erro) {
    mostrarAlerta(erro.message, 'danger');
  }
});
