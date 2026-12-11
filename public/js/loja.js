// loja.js - lógica do catálogo público: busca, filtro por categoria, ordem e cartões.
// Depende de api.js, utilidades.js e carrinho.js.

const lista = document.getElementById('lista-produtos');
const aviso = document.getElementById('aviso');
const campoBusca = document.getElementById('busca');
const filtroCategoria = document.getElementById('filtro-categoria');
const campoOrdem = document.getElementById('ordem');

let produtosAtuais = [];
let temporizadorBusca = null;

// Ordena a lista conforme a opção escolhida (os "mais recentes" já vêm assim do servidor)
function ordenar(produtos) {
  const copia = [...produtos];
  if (campoOrdem.value === 'menor') copia.sort((a, b) => a.preco - b.preco);
  if (campoOrdem.value === 'maior') copia.sort((a, b) => b.preco - a.preco);
  if (campoOrdem.value === 'nome') copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return copia;
}

// Cria o cartão de um produto (capa + nome + descrição + preço + botões)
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
  if (produto.categoria) corpo.appendChild(criarElemento('div', 'small text-muted', produto.categoria));

  const titulo = criarElemento('h5', 'card-title');
  const linkTitulo = criarElemento('a', 'text-decoration-none', produto.nome);
  linkTitulo.href = enderecoDetalhe;
  titulo.appendChild(linkTitulo);
  corpo.append(titulo, criarElemento('p', 'card-text', produto.descricao || ''));

  const linhaPreco = criarElemento('div', 'produto-preco mt-auto mb-2', moeda.format(produto.preco));
  if (produto.esgotado) linhaPreco.appendChild(criarElemento('span', 'badge text-bg-secondary ms-2 fs-6', 'Esgotado'));
  corpo.appendChild(linhaPreco);

  const temVideo = produto.midias.some((m) => m.tipo === 'video');
  const detalhes = criarElemento('a', 'btn btn-outline-primary btn-sm', temVideo ? 'Ver detalhes e vídeo' : 'Ver detalhes');
  detalhes.href = enderecoDetalhe;

  const adicionar = criarBotao(produto.esgotado ? 'Esgotado' : 'Adicionar ao carrinho', 'btn-primary', () => {
    adicionarAoCarrinho(produto.id);
    confirmarAdicao(adicionar);
  });
  adicionar.disabled = produto.esgotado;

  const botoes = criarElemento('div', 'd-flex flex-wrap gap-2');
  botoes.append(adicionar, detalhes);
  corpo.appendChild(botoes);

  cartao.appendChild(corpo);
  coluna.appendChild(cartao);
  return coluna;
}

// Desenha os produtos (ou a mensagem de "nenhum produto")
function desenhar() {
  lista.replaceChildren();

  if (produtosAtuais.length === 0) {
    const filtrando = campoBusca.value.trim() || filtroCategoria.value;
    aviso.textContent = filtrando
      ? 'Nenhum produto encontrado para esta busca.'
      : 'Nenhum produto disponível no momento.';
    aviso.hidden = false;
    return;
  }
  aviso.hidden = true;
  ordenar(produtosAtuais).forEach((produto) => lista.appendChild(criarCartao(produto)));
}

// Busca os produtos no servidor, já com a busca e a categoria escolhidas
async function carregarProdutos() {
  try {
    const consulta = new URLSearchParams();
    if (campoBusca.value.trim()) consulta.set('q', campoBusca.value.trim());
    if (filtroCategoria.value) consulta.set('categoria', filtroCategoria.value);

    const texto = consulta.toString();
    produtosAtuais = (await api('GET', '/produtos' + (texto ? '?' + texto : ''))).produtos;
    desenhar();
  } catch (erro) {
    aviso.textContent = erro.message;
    aviso.hidden = false;
  }
}

// Preenche o filtro com as categorias que existem; sem categorias, esconde o filtro
async function carregarCategorias() {
  try {
    const { categorias } = await api('GET', '/produtos/categorias');
    categorias.forEach((nome) => {
      const opcao = criarElemento('option', '', nome);
      opcao.value = nome;
      filtroCategoria.appendChild(opcao);
    });
    filtroCategoria.parentElement.hidden = categorias.length === 0;
  } catch (erro) {
    console.error('Não foi possível carregar as categorias dos produtos:', erro);
    filtroCategoria.parentElement.hidden = true;
  }
}

// Busca enquanto a pessoa digita (espera 300 ms depois da última tecla)
campoBusca.addEventListener('input', () => {
  clearTimeout(temporizadorBusca);
  temporizadorBusca = setTimeout(carregarProdutos, 300);
});
filtroCategoria.addEventListener('change', carregarProdutos);
campoOrdem.addEventListener('change', desenhar);

document.addEventListener('DOMContentLoaded', async () => {
  const avisoLoja = document.getElementById('aviso-loja');
  try {
    const loja = await obterInfoLoja();
    if (loja.aviso) {
      avisoLoja.textContent = loja.aviso;
      avisoLoja.hidden = false;
    }
  } catch (erro) {
    console.error('Não foi possível carregar as configurações públicas da loja:', erro);
  }
  await carregarCategorias();
  await carregarProdutos();
});
