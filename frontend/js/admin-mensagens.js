// admin-mensagens.js - seção "Mensagens": ler, responder, marcar como lida e excluir.
// Depende de api.js, utilidades.js e admin-menu.js (mostrarAviso e atualizarBadge).

const listaMensagens = document.getElementById('lista-mensagens');

// Cria o cartão de uma mensagem
function criarCartaoMensagem(m) {
  const cartao = criarElemento('div', 'card shadow' + (m.lida ? '' : ' mensagem-nova'));
  const corpo = criarElemento('div', 'card-body');

  // Cabeçalho: nome, e-mail, data e etiqueta "Nova"
  const cabecalho = criarElemento('div', 'd-flex flex-wrap justify-content-between gap-2 mb-2');
  const quem = criarElemento('div');
  quem.append(
    criarElemento('strong', '', m.nome),
    criarElemento('span', 'text-muted ms-2', m.email)
  );
  if (!m.lida) quem.appendChild(criarElemento('span', 'badge text-bg-warning ms-2', 'Nova'));
  cabecalho.append(quem, criarElemento('small', 'text-muted', formatarData(m.criado_em)));

  corpo.appendChild(cabecalho);
  if (m.assunto) corpo.appendChild(criarElemento('div', 'fw-semibold mb-1', m.assunto));
  corpo.appendChild(criarElemento('p', 'texto-mensagem mb-3', m.texto));

  // Botões
  const acoes = criarElemento('div', 'd-flex flex-wrap gap-2');

  // "Responder" abre o programa de e-mail do admin já com o destinatário
  const responder = criarElemento('a', 'btn btn-sm btn-primary', 'Responder por e-mail');
  responder.href =
    'mailto:' + encodeURIComponent(m.email) +
    '?subject=' + encodeURIComponent('Re: ' + (m.assunto || 'Sua mensagem na LojasLeo'));

  acoes.append(
    responder,
    criarBotao(m.lida ? 'Marcar como não lida' : 'Marcar como lida', 'btn-outline-primary', () =>
      alternarLida(m)
    ),
    criarBotao('Excluir', 'btn-outline-danger', () => excluirMensagem(m))
  );
  corpo.appendChild(acoes);

  cartao.appendChild(corpo);
  return cartao;
}

// Busca as mensagens e desenha a lista
async function carregarMensagens() {
  const { mensagens } = await api('GET', '/mensagens');
  listaMensagens.replaceChildren();

  if (mensagens.length === 0) {
    listaMensagens.appendChild(criarElemento('p', 'text-muted', 'Nenhuma mensagem recebida ainda.'));
  } else {
    mensagens.forEach((m) => listaMensagens.appendChild(criarCartaoMensagem(m)));
  }
  atualizarBadge();
}

// Marca como lida ou não lida
async function alternarLida(mensagem) {
  try {
    await api('PATCH', '/mensagens/' + mensagem.id + '/lida', { lida: !mensagem.lida });
    await carregarMensagens();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Exclui depois de pedir confirmação
async function excluirMensagem(mensagem) {
  if (!window.confirm('Excluir a mensagem de ' + mensagem.nome + '?')) return;
  try {
    await api('DELETE', '/mensagens/' + mensagem.id);
    mostrarAviso('Mensagem excluída', 'success');
    await carregarMensagens();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}
