// navbar.js - única responsabilidade: mostrar/esconder os botões do menu
// conforme o login. No HTML, cada item começa escondido (atributo hidden)
// e marca quando deve aparecer:
//   data-visivel="deslogado"  -> só para visitantes
//   data-visivel="logado"     -> só para quem fez login
//   data-visivel="admin"      -> só para administradores
// Depende de sessao.js.

function atualizarNavbar() {
  const usuario = usuarioLogado();
  const estado = !usuario ? 'deslogado' : usuario.perfil === 'admin' ? 'admin' : 'logado';

  document.querySelectorAll('[data-visivel]').forEach((item) => {
    const regras = item.dataset.visivel.split(' ');
    // Admin também enxerga os itens de "logado"
    const mostrar = regras.includes(estado) || (estado === 'admin' && regras.includes('logado'));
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
    botao.href = '/html/admin-produtos.html';
    botao.textContent = 'Painel admin';
    lugar.appendChild(botao);
  });

  // Botões "Sair"
  document.querySelectorAll('[data-acao="sair"]').forEach((botao) => {
    botao.addEventListener('click', sair);
  });
}

document.addEventListener('DOMContentLoaded', atualizarNavbar);
