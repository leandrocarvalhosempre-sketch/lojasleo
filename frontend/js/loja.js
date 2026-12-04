// loja.js - lógica do catálogo público: busca os produtos e desenha os cartões.
// Depende de api.js.

const lista = document.getElementById('lista-produtos');
const aviso = document.getElementById('aviso');

// Formata número como moeda brasileira: 49.9 -> R$ 49,90
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Cria o cartão de um produto.
// IMPORTANTE: usamos textContent (e não innerHTML) para o texto digitado
// pelo admin nunca ser interpretado como código (evita ataques XSS).
function criarCartao(produto) {
  const coluna = document.createElement('div');
  coluna.className = 'col-12 col-sm-6 col-lg-4';

  const cartao = document.createElement('div');
  cartao.className = 'card h-100 shadow-sm';

  if (produto.imagem_url) {
    const imagem = document.createElement('img');
    imagem.className = 'card-img-top produto-imagem';
    imagem.src = produto.imagem_url;
    imagem.alt = produto.nome;
    cartao.appendChild(imagem);
  }

  const corpo = document.createElement('div');
  corpo.className = 'card-body d-flex flex-column';

  const titulo = document.createElement('h5');
  titulo.className = 'card-title';
  titulo.textContent = produto.nome;

  const descricao = document.createElement('p');
  descricao.className = 'card-text text-muted';
  descricao.textContent = produto.descricao || '';

  const preco = document.createElement('div');
  preco.className = 'produto-preco mt-auto';
  preco.textContent = moeda.format(produto.preco);

  corpo.append(titulo, descricao, preco);
  cartao.appendChild(corpo);
  coluna.appendChild(cartao);
  return coluna;
}

// Busca os produtos e mostra na tela
async function carregarProdutos() {
  try {
    const { produtos } = await api('GET', '/produtos');

    if (produtos.length === 0) {
      aviso.textContent = 'Nenhum produto disponível no momento.';
      return;
    }
    aviso.classList.add('d-none');
    produtos.forEach((produto) => lista.appendChild(criarCartao(produto)));
  } catch (erro) {
    aviso.textContent = erro.message;
  }
}

document.addEventListener('DOMContentLoaded', carregarProdutos);
