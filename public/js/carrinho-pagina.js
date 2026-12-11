// carrinho-pagina.js - lógica da página do carrinho: mostra os itens com dados ATUAIS
// do servidor (preço, estoque), deixa mudar a quantidade e remover.
// Depende de api.js, utilidades.js, carrinho.js e rodape.js.

const areaItens = document.getElementById('itens');
const avisoCarrinho = document.getElementById('alerta');

// Produtos atuais vindos do servidor: { idDoProduto: produto }
let produtosAtuais = {};
let infoLoja = null;

// Mostra "vazio" ou "com itens"
function mostrarEstado(temItens) {
  document.getElementById('vazio').hidden = temItens;
  document.getElementById('conteudo').hidden = !temItens;
}

// Mostra um aviso no topo
function avisar(mensagem) {
  avisoCarrinho.textContent = mensagem;
  avisoCarrinho.hidden = false;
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
  if (produto.esgotado) dados.appendChild(criarElemento('div', 'small text-danger', 'Esgotado'));
  else if (produto.estoque !== null && produto.estoque <= 5) {
    dados.appendChild(criarElemento('div', 'small text-warning', 'Restam ' + produto.estoque + ' unidade(s)'));
  }

  const campo = criarElemento('input', 'form-control campo-quantidade');
  campo.type = 'number';
  campo.min = 1;
  campo.max = produto.estoque !== null ? Math.max(1, Math.min(QUANTIDADE_MAXIMA, produto.estoque)) : QUANTIDADE_MAXIMA;
  campo.value = item.quantidade;
  campo.disabled = produto.esgotado;
  campo.setAttribute('aria-label', 'Quantidade de ' + produto.nome);
  campo.addEventListener('change', () => {
    const nova = Math.floor(Number(campo.value));
    definirQuantidade(produto.id, Number.isFinite(nova) && nova >= 1 ? nova : 1);
    desenhar();
  });

  const subtotal = criarElemento(
    'div',
    'fw-bold text-nowrap',
    produto.esgotado ? '—' : moeda.format(produto.preco * item.quantidade)
  );
  const remover = criarBotao('Remover', 'btn-outline-danger', () => {
    removerDoCarrinho(produto.id);
    desenhar();
  });

  corpo.append(dados, campo, subtotal, remover);
  cartao.appendChild(corpo);
  return cartao;
}

// Redesenha os itens e os totais
function desenhar() {
  const itens = lerCarrinho().filter((i) => produtosAtuais[i.produtoId]);
  mostrarEstado(itens.length > 0);
  areaItens.replaceChildren();

  let subtotal = 0;
  let temEsgotado = false;
  itens.forEach((item) => {
    const produto = produtosAtuais[item.produtoId];
    if (produto.esgotado) temEsgotado = true;
    else subtotal += produto.preco * item.quantidade;
    areaItens.appendChild(criarLinhaItem(item, produto));
  });

  const frete = calcularFrete(subtotal, infoLoja);
  document.getElementById('subtotal').textContent = moeda.format(subtotal);
  document.getElementById('frete').textContent = textoFrete(frete);
  document.getElementById('total').textContent = moeda.format(subtotal + frete);

  // Com produto esgotado no carrinho, não dá para finalizar
  const botaoFinalizar = document.getElementById('btn-finalizar');
  botaoFinalizar.classList.toggle('disabled', temEsgotado);
  botaoFinalizar.setAttribute('aria-disabled', String(temEsgotado));
  document.getElementById('aviso-esgotado').hidden = !temEsgotado;
}

// Busca os dados atuais dos produtos do carrinho
async function carregar() {
  const itens = lerCarrinho();
  if (itens.length === 0) {
    mostrarEstado(false);
    return;
  }

  try {
    infoLoja = await obterInfoLoja();
    const { produtos } = await api('POST', '/produtos/carrinho', { ids: itens.map((i) => i.produtoId) });
    produtosAtuais = {};
    produtos.forEach((p) => {
      produtosAtuais[p.id] = p;
    });

    // Tira do carrinho o que saiu da loja
    const avisos = [];
    const disponiveis = itens.filter((i) => produtosAtuais[i.produtoId]);
    if (disponiveis.length < itens.length) {
      salvarCarrinho(disponiveis);
      avisos.push('Removemos do carrinho produtos que não estão mais disponíveis.');
    }

    // Ajusta quantidades acima do estoque
    disponiveis.forEach((item) => {
      const produto = produtosAtuais[item.produtoId];
      if (!produto.esgotado && produto.estoque !== null && item.quantidade > produto.estoque) {
        definirQuantidade(produto.id, produto.estoque);
        avisos.push('Ajustamos a quantidade de "' + produto.nome + '" ao estoque disponível (' + produto.estoque + ').');
      }
    });

    if (avisos.length > 0) avisar(avisos.join(' '));
    desenhar();
  } catch (erro) {
    avisar(erro.message);
  }
}

document.getElementById('btn-limpar').addEventListener('click', () => {
  limparCarrinho();
  desenhar();
});
document.addEventListener('DOMContentLoaded', carregar);
