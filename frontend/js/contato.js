// contato.js - lógica da página "Fale conosco".
// Só quem está logado envia mensagem: assim a resposta da loja aparece
// em "Minhas mensagens" só para a pessoa certa.
// Depende de api.js e sessao.js.

const formContato = document.getElementById('form-contato');
const avisoLogin = document.getElementById('precisa-login');
const alertaContato = document.getElementById('alerta');
const botaoEnviar = document.getElementById('btn-enviar');
const logado = usuarioLogado();

// Mostra uma mensagem (tipo: 'success' ou 'danger')
function mostrarAlertaContato(mensagem, tipo) {
  alertaContato.textContent = mensagem;
  alertaContato.className = 'alert alert-' + tipo;
}

// Visitante vê o convite para entrar; cliente logado vê o formulário
if (logado) {
  formContato.hidden = false;
  // Links como "Falar sobre este pedido" já trazem o assunto: contato.html?assunto=Pedido #12
  document.getElementById('c-assunto').value =
    (new URLSearchParams(window.location.search).get('assunto') || '').slice(0, 120);
  document.getElementById('quem').textContent =
    'Enviando como ' + logado.nome + ' (' + logado.email + ')';
} else {
  avisoLogin.hidden = false;
}

formContato.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  botaoEnviar.disabled = true; // evita clicar duas vezes

  try {
    const resposta = await api('POST', '/mensagens', {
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
