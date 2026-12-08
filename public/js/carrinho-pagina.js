// carrinho-pagina.js - lógica da página do carrinho: mostra os itens com dados
// ATUAIS do servidor, deixa mudar a quantidade e remover.
// Depende de api.js, utilidades.js e carrinho.js.

const areaItens = document.getElementById('itens');
const avisoCarrinho = document.getElementById('alerta');

// Produtos atuais vindos do servidor: { idDoProduto: produto }
let produtosAtuais = {};

// Mostra "vazio" ou "com itens"
function mostrarEstado(temItens) {
  document.getElementById('vazio').hidden = temItens;
  document.getElementById('conteudo').hidden = !temItens;
}

// Cria a linha de um item do carrinho
function criarLinhaItem(item, produto) {
  const cartao = criarElemento('div', 'card shadow-sm');
  const corpo = criarElemento('div', 'card-body d-flex flex-wrap align-items-center gap-3');

  if (produto.capa) {
    const imagem = criarElemento('img', 'miniatura-carrinho');
    imagem.src = produto.capa;
    imagem.alt = '';
    corpo.appendChild(imagem);
  }

  const dados = criarElemento('div', 'flex-grow-1');
  const link = criarElemento('a', 'fw-semibold text-decoration-none', produto.nome);
  link.href = '/html/produto.html?id=' + produto.id;
  dados.append(link, criarElemento('div', 'text-muted small', moeda.format(produto.preco) + ' cada'));

  const campo = criarElemento('input', 'form-control campo-quantidade');
  campo.type = 'number';
  campo.min = 1;
  campo.max = QUANTIDADE_MAXIMA;
  campo.value = item.quantidade;
  campo.setAttribute('aria-label', 'Quantidade de ' + produto.nome);
  campo.addEventListener('change', () => {
    const nova = Math.floor(Number(campo.value));
    definirQuantidade(produto.id, Number.isFinite(nova) && nova >= 1 ? nova : 1);
    desenhar();
  });

  const subtotal = criarElemento('div', 'fw-bold text-nowrap', moeda.format(produto.preco * item.quantidade));
  const remover = criarBotao('Remover', 'btn-outline-danger', () => {
    removerDoCarrinho(produto.id);
    desenhar();
  });

  corpo.append(dados, campo, subtotal, remover);
  cartao.appendChild(corpo);
  return cartao;
}

// Redesenha os itens e o total
function desenhar() {
  const itens = lerCarrinho().filter((i) => produtosAtuais[i.produtoId]);
  mostrarEstado(itens.length > 0);
  areaItens.replaceChildren();

  let total = 0;
  itens.forEach((item) => {
    const produto = produtosAtuais[item.produtoId];
    total += produto.preco * item.quantidade;
    areaItens.appendChild(criarLinhaItem(item, produto));
  });
  document.getElementById('total').textContent = moeda.format(total);
}

// Busca os dados atuais dos produtos do carrinho
async function carregar() {
  const itens = lerCarrinho();
  if (itens.length === 0) {
    mostrarEstado(false);
    return;
  }

  try {
    const { produtos } = await api('POST', '/produtos/carrinho', { ids: itens.map((i) => i.produtoId) });
    produtosAtuais = {};
    produtos.forEach((p) => {
      produtosAtuais[p.id] = p;
    });

    // Tira do carrinho o que saiu da loja e avisa
    const disponiveis = itens.filter((i) => produtosAtuais[i.produtoId]);
    if (disponiveis.length < itens.length) {
      salvarCarrinho(disponiveis);
      avisoCarrinho.textContent = 'Removemos do carrinho produtos que não estão mais disponíveis.';
      avisoCarrinho.hidden = false;
    }
    desenhar();
  } catch (erro) {
    avisoCarrinho.textContent = erro.message;
    avisoCarrinho.hidden = false;
  }
}

document.getElementById('btn-limpar').addEventListener('click', () => {
  limparCarrinho();
  desenhar();
});
document.addEventListener('DOMContentLoaded', carregar);
