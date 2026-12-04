// cadastro.js - lógica da página de cadastro de clientes.
// Depende de api.js e sessao.js.

const formulario = document.getElementById('form-cadastro');
const alerta = document.getElementById('alerta');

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

  try {
    const { token, usuario } = await api('POST', '/auth/cadastro', {
      nome: document.getElementById('nome').value,
      email: document.getElementById('email').value,
      senha,
    });

    // Já entra logado depois de cadastrar
    salvarSessao(token, usuario);
    window.location.href = '/html/loja.html';
  } catch (erro) {
    alerta.textContent = erro.message;
    alerta.classList.remove('d-none');
  }
});
