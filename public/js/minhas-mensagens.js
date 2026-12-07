// minhas-mensagens.js - o cliente vê as conversas dele com a loja e responde.
// Depende de api.js, sessao.js, utilidades.js e conversa.js.

const listaConversas = document.getElementById('lista');
const alertaConversas = document.getElementById('alerta');

// Mostra uma mensagem de erro no topo
function mostrarErroConversa(mensagem) {
  alertaConversas.textContent = mensagem;
  alertaConversas.className = 'alert alert-danger';
}

// Cria o cartão de uma conversa
function criarCartaoConversa(m) {
  const cartao = criarElemento('div', 'card shadow');
  const corpo = criarElemento('div', 'card-body');

  corpo.appendChild(criarElemento('div', 'fw-semibold mb-2', m.assunto || 'Mensagem sem assunto'));

  const conversa = criarElemento('div', 'd-grid gap-2');
  conversa.appendChild(criarBalao({ texto: m.texto, rotulo: 'Você', data: m.criado_em, ehMeu: true }));
  m.respostas.forEach((r) => {
    const doCliente = r.autor === 'cliente';
    conversa.appendChild(
      criarBalao({
        texto: r.texto,
        rotulo: doCliente ? 'Você' : 'LojasLeo',
        data: r.criado_em,
        ehMeu: doCliente,
        nova: r.nova, // resposta da loja que ainda não tinha sido vista
      })
    );
  });
  corpo.appendChild(conversa);

  corpo.appendChild(criarFormularioResposta((texto) => responder(m, texto), 'Enviar'));
  cartao.appendChild(corpo);
  return cartao;
}

// Busca as conversas, desenha e marca as respostas como vistas
async function carregar() {
  const { mensagens } = await api('GET', '/mensagens/minhas');
  listaConversas.replaceChildren();

  if (mensagens.length === 0) {
    listaConversas.appendChild(
      criarElemento('p', 'text-muted', 'Você ainda não enviou mensagens. Use o botão "Nova mensagem".')
    );
  } else {
    mensagens.forEach((m) => listaConversas.appendChild(criarCartaoConversa(m)));
  }

  // As etiquetas "Nova" já foram mostradas: agora contam como vistas
  await api('POST', '/mensagens/minhas/vistas');
}

// O cliente continua a conversa
async function responder(mensagem, texto) {
  try {
    await api('POST', '/mensagens/minhas/' + mensagem.id + '/respostas', { texto });
    await carregar();
  } catch (erro) {
    mostrarErroConversa(erro.message);
  }
}

// Ao abrir: precisa estar logado
document.addEventListener('DOMContentLoaded', async () => {
  if (!usuarioLogado()) {
    window.location.href = '/html/login.html';
    return;
  }
  try {
    await carregar();
  } catch (erro) {
    limparSessao(); // login vencido: volta para entrar de novo
    window.location.href = '/html/login.html';
  }
});
