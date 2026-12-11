// carrinho.js - o carrinho de compras, guardado no navegador (localStorage).
// Guardamos SÓ o código do produto e a quantidade. Preços e nomes sempre vêm do
// servidor (assim ninguém consegue mexer no valor do pedido).

const CHAVE_CARRINHO = 'leoagents_carrinho';
const QUANTIDADE_MAXIMA = 20; // por produto (o servidor também confere)

// Lê o carrinho. Se estiver quebrado ou adulterado, ignora o que não servir.
function lerCarrinho() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || '[]');
    if (!Array.isArray(dados)) return [];
    return dados
      .filter((i) => i && Number.isInteger(i.produtoId) && i.produtoId > 0 && Number.isInteger(i.quantidade) && i.quantidade >= 1)
      .map((i) => ({ produtoId: i.produtoId, quantidade: Math.min(i.quantidade, QUANTIDADE_MAXIMA) }));
  } catch (erro) {
    return [];
  }
}

// Grava o carrinho e atualiza o número no menu
function salvarCarrinho(itens) {
  try {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens));
  } catch (erro) {
    // navegador sem armazenamento (ex: modo privado restrito): o carrinho não persiste
  }
  atualizarSeloCarrinho();
}

// Adiciona um produto (ou soma a quantidade, se já estiver no carrinho)
function adicionarAoCarrinho(produtoId, quantidade = 1) {
  const itens = lerCarrinho();
  const existente = itens.find((i) => i.produtoId === produtoId);
  if (existente) {
    existente.quantidade = Math.min(existente.quantidade + quantidade, QUANTIDADE_MAXIMA);
  } else {
    itens.push({ produtoId, quantidade: Math.min(quantidade, QUANTIDADE_MAXIMA) });
  }
  salvarCarrinho(itens);
}

// Define a quantidade de um produto (zero ou menos remove do carrinho)
function definirQuantidade(produtoId, quantidade) {
  const itens = lerCarrinho()
    .map((i) => (i.produtoId === produtoId ? { ...i, quantidade: Math.min(quantidade, QUANTIDADE_MAXIMA) } : i))
    .filter((i) => i.quantidade >= 1);
  salvarCarrinho(itens);
}

function removerDoCarrinho(produtoId) {
  salvarCarrinho(lerCarrinho().filter((i) => i.produtoId !== produtoId));
}

function limparCarrinho() {
  salvarCarrinho([]);
}

// Total de unidades no carrinho
function contarItensCarrinho() {
  return lerCarrinho().reduce((soma, i) => soma + i.quantidade, 0);
}

// Mostra a quantidade de itens no selo do menu (elementos com data-badge-carrinho)
function atualizarSeloCarrinho() {
  const total = contarItensCarrinho();
  document.querySelectorAll('[data-badge-carrinho]').forEach((selo) => {
    selo.textContent = total;
    selo.hidden = total === 0;
  });
}

// Troca o texto de um botão por um instante ("Adicionado!") e volta ao normal
function confirmarAdicao(botao) {
  const textoOriginal = botao.textContent;
  botao.textContent = 'Adicionado!';
  setTimeout(() => {
    botao.textContent = textoOriginal;
  }, 1200);
}

// Frete estimado (em reais): grátis acima de certo valor; senão o valor fixo da loja.
// "loja" vem de obterInfoLoja(). O servidor recalcula tudo na hora do pedido.
function calcularFrete(subtotal, loja) {
  if (!loja) return 0;
  if (
    loja.frete_gratis_acima !== null &&
    Math.round(subtotal * 100) >= Math.round(loja.frete_gratis_acima * 100)
  ) return 0;
  return loja.frete_fixo;
}

// Texto do frete para mostrar na tela
function textoFrete(frete) {
  return frete === 0 ? 'Grátis' : moeda.format(frete);
}

document.addEventListener('DOMContentLoaded', atualizarSeloCarrinho);
