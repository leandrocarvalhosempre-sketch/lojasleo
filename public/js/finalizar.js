// finalizar.js - lógica da página "Finalizar pedido": confere o login, deixa escolher
// entrega ou retirada, mostra o resumo com frete e envia o pedido.
// O servidor recalcula o total e o frete com os dados dele.
// Depende de api.js, sessao.js, utilidades.js, carrinho.js e rodape.js.

const formPedido = document.getElementById('form-pedido');
const alertaPedido = document.getElementById('alerta');
const botaoConfirmar = document.getElementById('btn-confirmar');
const camposEndereco = document.getElementById('campos-endereco');

let infoLoja = null;
let itensDoResumo = []; // [{ nome, quantidade, subtotal }]
let subtotalPedido = 0;

// Mostra uma mensagem de erro no topo
function mostrarErroPedido(mensagem) {
  alertaPedido.textContent = mensagem;
  alertaPedido.hidden = false;
  alertaPedido.scrollIntoView({ block: 'nearest' });
}

// 'entrega' ou 'retirada'
function tipoEscolhido() {
  return document.querySelector('input[name="tipo-entrega"]:checked').value;
}

// Desenha o resumo (itens, subtotal, frete e total) conforme o tipo de entrega
function desenharResumo() {
  const retirada = tipoEscolhido() === 'retirada';
  const frete = retirada ? 0 : calcularFrete(subtotalPedido, infoLoja);
  const resumo = document.getElementById('resumo');
  resumo.replaceChildren();

  const linha = (texto, valor, classe) => {
    const elemento = criarElemento('div', 'd-flex justify-content-between gap-3 small ' + classe);
    elemento.append(criarElemento('span', '', texto), criarElemento('span', 'text-nowrap', valor));
    return elemento;
  };

  itensDoResumo.forEach((i) => resumo.appendChild(linha(i.quantidade + ' \u00d7 ' + i.nome, moeda.format(i.subtotal), 'mb-1')));
  resumo.appendChild(linha('Subtotal', moeda.format(subtotalPedido), 'mt-2 pt-2 border-top'));
  resumo.appendChild(linha(retirada ? 'Retirada na loja' : 'Frete', retirada ? 'Grátis' : textoFrete(frete), ''));

  const total = criarElemento('div', 'd-flex justify-content-between fw-bold mt-2 pt-2 border-top');
  total.append(criarElemento('span', '', 'Total'), criarElemento('span', 'produto-preco', moeda.format(subtotalPedido + frete)));
  resumo.appendChild(total);
}

// Mostra ou esconde os campos de endereço (na retirada não são necessários)
function atualizarTipoEntrega() {
  const retirada = tipoEscolhido() === 'retirada';
  camposEndereco.hidden = retirada;
  camposEndereco.querySelectorAll('[data-obrigatorio]').forEach((campo) => {
    campo.required = !retirada;
  });

  const info = document.getElementById('info-retirada');
  info.hidden = !retirada;
  if (retirada && infoLoja) {
    info.textContent = [infoLoja.endereco, infoLoja.horario && 'Atendimento: ' + infoLoja.horario].filter(Boolean).join(' \u00b7 ');
  }
  desenharResumo();
}

// Busca os produtos do carrinho com os dados atuais e monta o resumo
async function carregarResumo() {
  const itens = lerCarrinho();
  const { produtos } = await api('POST', '/produtos/carrinho', { ids: itens.map((i) => i.produtoId) });
  const porId = {};
  produtos.forEach((p) => {
    porId[p.id] = p;
  });

  const disponiveis = itens.filter((i) => porId[i.produtoId]);
  if (disponiveis.length < itens.length) salvarCarrinho(disponiveis); // tira o que saiu da loja
  if (disponiveis.length === 0 || disponiveis.some((i) => porId[i.produtoId].esgotado)) {
    window.location.href = '/html/carrinho.html'; // vazio ou com produto esgotado: volta ao carrinho
    return false;
  }

  itensDoResumo = disponiveis.map((i) => ({
    nome: porId[i.produtoId].nome,
    quantidade: i.quantidade,
    subtotal: porId[i.produtoId].preco * i.quantidade,
  }));
  subtotalPedido = itensDoResumo.reduce((soma, i) => soma + i.subtotal, 0);
  return true;
}

// Envia o pedido
formPedido.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  alertaPedido.hidden = true;
  botaoConfirmar.disabled = true; // evita criar dois pedidos com um duplo clique

  const retirada = tipoEscolhido() === 'retirada';
  const campo = (id) => (retirada && camposEndereco.contains(document.getElementById(id)) ? '' : document.getElementById(id).value);
  try {
    const { pedido } = await api('POST', '/pedidos', {
      itens: lerCarrinho().map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })),
      tipoEntrega: tipoEscolhido(),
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
      observacoes: document.getElementById('e-observacoes').value,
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

document.querySelectorAll('input[name="tipo-entrega"]').forEach((opcao) => {
  opcao.addEventListener('change', atualizarTipoEntrega);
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
    infoLoja = await obterInfoLoja();
    if (infoLoja && infoLoja.aceita_retirada) document.getElementById('opcao-retirada').hidden = false;

    if (await carregarResumo()) {
      atualizarTipoEntrega();
      document.getElementById('conteudo').hidden = false;
    }
  } catch (erro) {
    mostrarErroPedido(erro.message);
  }
});
