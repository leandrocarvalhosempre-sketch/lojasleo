// admin-mensagens.js - seção "Mensagens": conversa com os clientes dentro do site.
// Depende de api.js, utilidades.js, conversa.js e admin-menu.js (mostrarAviso e atualizarBadge).

const listaMensagens = document.getElementById('lista-mensagens');

// Cria o cartão de uma conversa
function criarCartaoMensagem(m) {
  const cartao = criarElemento('div', 'card shadow' + (m.lida ? '' : ' mensagem-nova'));
  const corpo = criarElemento('div', 'card-body');

  // Cabeçalho: quem escreveu e a etiqueta "Nova"
  const cabecalho = criarElemento('div', 'mb-2');
  cabecalho.append(
    criarElemento('strong', '', m.nome),
    criarElemento('span', 'text-muted ms-2', m.email)
  );
  if (!m.lida) cabecalho.appendChild(criarElemento('span', 'badge text-bg-warning ms-2', 'Nova'));
  corpo.appendChild(cabecalho);

  if (m.assunto) corpo.appendChild(criarElemento('div', 'fw-semibold mb-2', m.assunto));

  // A conversa: mensagem do cliente + respostas, em ordem
  const conversa = criarElemento('div', 'd-grid gap-2');
  conversa.appendChild(criarBalao({ texto: m.texto, rotulo: m.nome, data: m.criado_em, ehMeu: false }));
  m.respostas.forEach((r) => {
    const daLoja = r.autor === 'admin';
    conversa.appendChild(
      criarBalao({ texto: r.texto, rotulo: daLoja ? 'Você (LojasLeo)' : m.nome, data: r.criado_em, ehMeu: daLoja })
    );
  });
  corpo.appendChild(conversa);

  // Caixa de resposta (só se a mensagem estiver ligada a uma conta de cliente)
  if (m.tem_conta) {
    corpo.appendChild(criarFormularioResposta((texto) => responder(m, texto), 'Enviar resposta'));
  } else {
    corpo.appendChild(
      criarElemento(
        'p',
        'small text-muted mt-3 mb-0',
        'Mensagem antiga, de antes das conversas no site: o cliente não tem conta ligada, então não dá para responder por aqui.'
      )
    );
  }

  // Botões
  const acoes = criarElemento('div', 'd-flex flex-wrap gap-2 mt-3');
  acoes.append(
    criarBotao(m.lida ? 'Marcar como não lida' : 'Marcar como lida', 'btn-outline-primary', () => alternarLida(m)),
    criarBotao('Excluir', 'btn-outline-danger', () => excluirMensagem(m))
  );
  corpo.appendChild(acoes);

  cartao.appendChild(corpo);
  return cartao;
}

// Busca as conversas e desenha a lista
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

// A loja responde ao cliente (a resposta fica salva no site)
async function responder(mensagem, texto) {
  try {
    await api('POST', '/mensagens/' + mensagem.id + '/respostas', { texto });
    mostrarAviso('Resposta enviada', 'success');
    await carregarMensagens();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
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

// Exclui a conversa depois de pedir confirmação
async function excluirMensagem(mensagem) {
  if (!window.confirm('Excluir a conversa de ' + mensagem.nome + '?')) return;
  try {
    await api('DELETE', '/mensagens/' + mensagem.id);
    mostrarAviso('Mensagem excluída', 'success');
    await carregarMensagens();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}
