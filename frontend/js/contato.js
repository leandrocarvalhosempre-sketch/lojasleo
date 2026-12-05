// contato.js - lógica da página "Fale conosco".
// Depende de api.js e sessao.js.

const formContato = document.getElementById('form-contato');
const alertaContato = document.getElementById('alerta');
const botaoEnviar = document.getElementById('btn-enviar');

// Mostra uma mensagem (tipo: 'success' ou 'danger')
function mostrarAlertaContato(mensagem, tipo) {
  alertaContato.textContent = mensagem;
  alertaContato.className = 'alert alert-' + tipo;
}

// Se o cliente está logado, já preenche nome e e-mail para ele
const logado = usuarioLogado();
if (logado) {
  document.getElementById('c-nome').value = logado.nome;
  document.getElementById('c-email').value = logado.email;
}

formContato.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  botaoEnviar.disabled = true; // evita clicar duas vezes

  try {
    const resposta = await api('POST', '/mensagens', {
      nome: document.getElementById('c-nome').value,
      email: document.getElementById('c-email').value,
      assunto: document.getElementById('c-assunto').value,
      texto: document.getElementById('c-texto').value,
    });

    mostrarAlertaContato(resposta.mensagem, 'success');
    document.getElementById('c-assunto').value = '';
    document.getElementById('c-texto').value = '';
  } catch (erro) {
    mostrarAlertaContato(erro.message, 'danger');
  } finally {
    botaoEnviar.disabled = false;
  }
});
