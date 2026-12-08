// loja.js - lógica do catálogo público: busca os produtos e desenha os cartões.
// Depende de api.js, utilidades.js e carrinho.js.

const lista = document.getElementById('lista-produtos');
const aviso = document.getElementById('aviso');

// Cria o cartão de um produto (capa + nome + descrição + preço + botão)
function criarCartao(produto) {
  const enderecoDetalhe = '/html/produto.html?id=' + produto.id;
  const coluna = criarElemento('div', 'col-12 col-sm-6 col-lg-4');
  const cartao = criarElemento('div', 'card h-100 shadow-sm');

  // A capa também é um link para a página do produto
  if (produto.capa) {
    const linkCapa = criarElemento('a');
    linkCapa.href = enderecoDetalhe;
    const imagem = criarElemento('img', 'card-img-top produto-imagem');
    imagem.src = produto.capa;
    imagem.alt = produto.nome;
    imagem.loading = 'lazy';
    linkCapa.appendChild(imagem);
    cartao.appendChild(linkCapa);
  }

  const corpo = criarElemento('div', 'card-body d-flex flex-column');
  const titulo = criarElemento('h5', 'card-title');
  const linkTitulo = criarElemento('a', 'text-decoration-none', produto.nome);
  linkTitulo.href = enderecoDetalhe;
  titulo.appendChild(linkTitulo);

  corpo.append(
    titulo,
    criarElemento('p', 'card-text', produto.descricao || ''),
    criarElemento('div', 'produto-preco mt-auto mb-2', moeda.format(produto.preco))
  );

  const temVideo = produto.midias.some((m) => m.tipo === 'video');
  const detalhes = criarElemento('a', 'btn btn-outline-primary btn-sm', temVideo ? 'Ver detalhes e vídeo' : 'Ver detalhes');
  detalhes.href = enderecoDetalhe;

  const adicionar = criarBotao('Adicionar ao carrinho', 'btn-primary', () => {
    adicionarAoCarrinho(produto.id);
    confirmarAdicao(adicionar);
  });

  const botoes = criarElemento('div', 'd-flex flex-wrap gap-2');
  botoes.append(adicionar, detalhes);
  corpo.appendChild(botoes);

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
