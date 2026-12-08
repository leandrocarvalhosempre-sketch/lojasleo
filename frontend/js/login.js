// login.js - lógica da tela de login (única para todos).
// Quem entra com a conta de admin vai para o painel; os demais, para a loja.
// Se o e-mail ainda não foi confirmado, aparece o botão para reenviar o link.
// Depende de api.js e sessao.js.

const formulario = document.getElementById('form-login');
const alerta = document.getElementById('alerta');
const areaReenviar = document.getElementById('area-reenviar');

// Mostra uma mensagem de erro na tela
function mostrarErro(mensagem) {
  alerta.textContent = mensagem;
  alerta.classList.remove('d-none');
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // impede a página de recarregar
  alerta.classList.add('d-none');
  areaReenviar.hidden = true;

  try {
    const { token, usuario } = await api('POST', '/auth/login', {
      email: document.getElementById('email').value,
      senha: document.getElementById('senha').value,
    });

    salvarSessao(token, usuario);

    // Se a pessoa veio de uma página que pediu login (ex: finalizar pedido), volta para ela.
    // Só aceitamos endereços internos do site (evita redirecionar para sites de terceiros).
    const voltar = sessionStorage.getItem('leoagents_voltar');
    sessionStorage.removeItem('leoagents_voltar');
    if (voltar && /^\/html\/[a-z-]+\.html$/.test(voltar) && usuario.perfil !== 'admin') {
      window.location.href = voltar;
      return;
    }

    // O servidor diz o perfil: admin vai para o painel, cliente para a loja
    window.location.href =
      usuario.perfil === 'admin' ? '/html/admin.html' : '/html/loja.html';
  } catch (erro) {
    mostrarErro(erro.message);
    // Senha certa, mas falta confirmar o e-mail: oferece reenviar o link
    if (erro.codigo === 'EMAIL_NAO_VERIFICADO') areaReenviar.hidden = false;
  }
});

// Botão "Reenviar e-mail de confirmação"
document.getElementById('btn-reenviar').addEventListener('click', async () => {
  const mensagem = document.getElementById('reenviar-msg');
  try {
    const resposta = await api('POST', '/auth/reenviar-verificacao', {
      email: document.getElementById('email').value,
    });
    mensagem.textContent = resposta.mensagem;

    // Só em desenvolvimento e sem e-mail configurado: link direto para testar
    if (resposta.tokenDesenvolvimento) {
      const link = document.getElementById('link-dev');
      link.href = '/html/verificar-email.html?token=' + resposta.tokenDesenvolvimento;
      link.hidden = false;
    }
  } catch (erro) {
    mensagem.textContent = erro.message;
  }
});
