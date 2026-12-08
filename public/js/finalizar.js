// finalizar.js - lógica da página "Finalizar pedido": confere o login, mostra o resumo
// e envia o pedido. O servidor recalcula o total com os preços dele.
// Depende de api.js, sessao.js, utilidades.js e carrinho.js.

const formPedido = document.getElementById('form-pedido');
const alertaPedido = document.getElementById('alerta');
const botaoConfirmar = document.getElementById('btn-confirmar');

// Mostra uma mensagem de erro no topo
function mostrarErroPedido(mensagem) {
  alertaPedido.textContent = mensagem;
  alertaPedido.hidden = false;
  alertaPedido.scrollIntoView({ block: 'nearest' });
}

// Desenha o resumo (itens e total) com os dados atuais do servidor
async function carregarResumo() {
  const itens = lerCarrinho();
  const { produtos } = await api('POST', '/produtos/carrinho', { ids: itens.map((i) => i.produtoId) });
  const porId = {};
  produtos.forEach((p) => {
    porId[p.id] = p;
  });

  const disponiveis = itens.filter((i) => porId[i.produtoId]);
  if (disponiveis.length < itens.length) salvarCarrinho(disponiveis); // tira o que saiu da loja
  if (disponiveis.length === 0) {
    window.location.href = '/html/carrinho.html';
    return false;
  }

  const resumo = document.getElementById('resumo');
  resumo.replaceChildren();
  let total = 0;
  disponiveis.forEach((item) => {
    const produto = porId[item.produtoId];
    total += produto.preco * item.quantidade;
    const linha = criarElemento('div', 'd-flex justify-content-between gap-3 small mb-1');
    linha.append(
      criarElemento('span', '', item.quantidade + ' \u00d7 ' + produto.nome),
      criarElemento('span', 'text-nowrap', moeda.format(produto.preco * item.quantidade))
    );
    resumo.appendChild(linha);
  });

  const linhaTotal = criarElemento('div', 'd-flex justify-content-between fw-bold mt-2 pt-2 border-top');
  linhaTotal.append(criarElemento('span', '', 'Total'), criarElemento('span', 'produto-preco', moeda.format(total)));
  resumo.appendChild(linhaTotal);
  return true;
}

// Envia o pedido
formPedido.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  alertaPedido.hidden = true;
  botaoConfirmar.disabled = true; // evita criar dois pedidos com um duplo clique

  const campo = (id) => document.getElementById(id).value;
  try {
    const { pedido } = await api('POST', '/pedidos', {
      itens: lerCarrinho().map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })),
      entrega: {
        nome: campo('e-nome'),
        telefone: campo('e-telefone'),
        cep: campo('e-cep'),
        logradouro: campo('e-logradouro'),
        numero: campo('e-numero'),
        complemento: campo('e-complemento'),
        bairro: campo('e-bairro'),
        cidade: campo('e-cidade'),
        uf: campo('e-uf'),
      },
      observacoes: campo('e-observacoes'),
    });

    limparCarrinho();
    document.getElementById('conteudo').hidden = true;
    document.getElementById('sucesso').hidden = false;
    document.getElementById('sucesso-numero').textContent = '#' + pedido.id;
    document.getElementById('sucesso-total').textContent = 'Total: ' + moeda.format(pedido.total);
    document.getElementById('sucesso-falar').href =
      '/html/contato.html?assunto=' + encodeURIComponent('Pedido #' + pedido.id);
    window.scrollTo({ top: 0 });
  } catch (erro) {
    mostrarErroPedido(erro.message);
    botaoConfirmar.disabled = false;
  }
});

// Ao abrir: precisa ter itens no carrinho e estar logado
document.addEventListener('DOMContentLoaded', async () => {
  if (lerCarrinho().length === 0) {
    window.location.href = '/html/carrinho.html';
    return;
  }

  const logado = usuarioLogado();
  if (!logado) {
    // Depois de entrar, o login traz a pessoa de volta para cá
    sessionStorage.setItem('leoagents_voltar', '/html/finalizar.html');
    window.location.href = '/html/login.html';
    return;
  }
  document.getElementById('e-nome').value = logado.nome;

  try {
    if (await carregarResumo()) document.getElementById('conteudo').hidden = false;
  } catch (erro) {
    mostrarErroPedido(erro.message);
  }
});
