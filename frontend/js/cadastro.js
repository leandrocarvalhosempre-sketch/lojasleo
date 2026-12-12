// cadastro.js - lógica da página de cadastro de clientes.
// Depois de cadastrar, o cliente precisa confirmar o e-mail para poder entrar.
// Depende de api.js.

const formulario = document.getElementById('form-cadastro');
const alerta = document.getElementById('alerta');

// Troca o formulário pela mensagem de "confirme seu e-mail"
function mostrarSucesso(resposta, email) {
  formulario.hidden = true;
  document.getElementById('rodape-cadastro').hidden = true;
  document.getElementById('sucesso').hidden = false;
  document.getElementById('sucesso-texto').textContent = resposta.emailEnviado
    ? `${resposta.mensagem} Confira ${email} e também a caixa de spam.`
    : `${resposta.mensagem} O endereço informado foi ${email}.`;

  document.getElementById('instrucao-email').textContent = resposta.emailEnviado
    ? 'Se a mensagem não aparecer, verifique a caixa de spam. Você também pode pedir um novo envio na tela de login.'
    : 'A confirmação não foi enviada. Tente reenviar pela tela de login ou contate a loja.';

  // Em desenvolvimento, oferece um link direto quando o SMTP não entrega.
  if (resposta.tokenDesenvolvimento) {
    document.getElementById('link-dev').href =
      '/html/verificar-email.html?token=' + resposta.tokenDesenvolvimento;
    document.getElementById('area-dev').hidden = false;
    document.getElementById('area-dev-texto').textContent =
      'O e-mail não foi entregue. Use este link para confirmar a conta de teste.';
  }
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  alerta.classList.add('d-none');

  const senha = document.getElementById('senha').value;

  // Confere se as duas senhas digitadas são iguais
  if (senha !== document.getElementById('senha2').value) {
    alerta.textContent = 'As senhas não são iguais';
    alerta.classList.remove('d-none');
    return;
  }

  const email = document.getElementById('email').value.trim();
  try {
    const resposta = await api('POST', '/auth/cadastro', {
      nome: document.getElementById('nome').value,
      email,
      senha,
      aceitoTermos: document.getElementById('aceito').checked,
    });
    mostrarSucesso(resposta, email);
  } catch (erro) {
    alerta.textContent = erro.message;
    alerta.classList.remove('d-none');
  }
});
