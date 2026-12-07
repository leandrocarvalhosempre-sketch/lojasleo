// navbar.js - única responsabilidade: mostrar/esconder os botões do menu
// conforme o login. No HTML, cada item começa escondido (atributo hidden)
// e marca quando deve aparecer:
//   data-visivel="deslogado"  -> só para visitantes
//   data-visivel="cliente"    -> só para clientes logados
//   data-visivel="logado"     -> para qualquer pessoa logada (cliente ou admin)
// Depende de api.js e sessao.js.

// Mostra no menu quantas respostas novas da loja o cliente ainda não viu
async function atualizarAvisoMensagens() {
  const selo = document.querySelector('[data-badge-mensagens]');
  if (!selo) return;
  try {
    const { novas } = await api('GET', '/mensagens/minhas/novas');
    selo.textContent = novas;
    selo.hidden = novas === 0;
  } catch (erro) {
    // O aviso é só um detalhe: se falhar, ignoramos
  }
}

function atualizarNavbar() {
  const usuario = usuarioLogado();
  const estado = !usuario ? 'deslogado' : usuario.perfil === 'admin' ? 'admin' : 'cliente';

  document.querySelectorAll('[data-visivel]').forEach((item) => {
    const regras = item.dataset.visivel.split(' ');
    // "logado" vale para cliente e admin
    const mostrar = regras.includes(estado) || (estado !== 'deslogado' && regras.includes('logado'));
    item.hidden = !mostrar; // atributo "hidden" esconde o elemento
  });

  // Mostra o nome da pessoa onde houver data-nome-usuario
  document.querySelectorAll('[data-nome-usuario]').forEach((item) => {
    item.textContent = usuario ? usuario.nome : '';
  });

  // O botão do painel NÃO existe no HTML: só é criado aqui quando o admin está logado.
  // (Quem não é admin nunca vê esse link na página.)
  document.querySelectorAll('[data-extra-menu]').forEach((lugar) => {
    lugar.replaceChildren();
    if (estado !== 'admin') return;

    const botao = document.createElement('a');
    botao.className = 'btn btn-primary';
    botao.href = '/html/admin.html';
    botao.textContent = 'Painel admin';
    lugar.appendChild(botao);
  });

  // Botões "Sair"
  document.querySelectorAll('[data-acao="sair"]').forEach((botao) => {
    botao.addEventListener('click', sair);
  });

  if (estado === 'cliente') atualizarAvisoMensagens();
}

document.addEventListener('DOMContentLoaded', atualizarNavbar);
