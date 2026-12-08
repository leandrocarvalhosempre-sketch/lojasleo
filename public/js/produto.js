// produto.js - lógica da página de um produto: busca os dados e monta a galeria.
// Depende de api.js, utilidades.js e carrinho.js.

const visor = document.getElementById('visor');
const miniaturas = document.getElementById('miniaturas');
const aviso = document.getElementById('aviso');

// Mostra uma mídia (imagem ou vídeo) no visor grande
function mostrarNoVisor(midia, nomeProduto) {
  visor.replaceChildren();

  if (midia.tipo === 'video') {
    const video = criarElemento('video', 'visor-midia');
    video.src = midia.url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    visor.appendChild(video);
  } else {
    const imagem = criarElemento('img', 'visor-midia');
    imagem.src = midia.url;
    imagem.alt = nomeProduto;
    visor.appendChild(imagem);
  }

  // Destaca a miniatura que está sendo mostrada
  miniaturas.querySelectorAll('[data-midia]').forEach((item) => {
    item.classList.toggle('ativa', Number(item.dataset.midia) === midia.id);
  });
}

// Cria a miniatura clicável de uma mídia
function criarMiniatura(midia, produto) {
  let item;
  if (midia.tipo === 'video') {
    item = criarElemento('button', 'miniatura miniatura-video', '▶ Vídeo');
    item.type = 'button';
  } else {
    item = criarElemento('img', 'miniatura');
    item.src = midia.url;
    item.alt = 'Foto de ' + produto.nome;
  }
  item.dataset.midia = midia.id;
  item.addEventListener('click', () => mostrarNoVisor(midia, produto.nome));
  return item;
}

// Busca o produto (o id vem do endereço: produto.html?id=3) e desenha a página
async function carregarProduto() {
  const id = new URLSearchParams(window.location.search).get('id');

  try {
    const { produto } = await api('GET', '/produtos/' + encodeURIComponent(id));

    document.title = produto.nome + ' - LojasLeo';
    document.getElementById('nome').textContent = produto.nome;
    document.getElementById('preco').textContent = moeda.format(produto.preco);
    document.getElementById('descricao').textContent = produto.descricao || '';

    produto.midias.forEach((midia) => miniaturas.appendChild(criarMiniatura(midia, produto)));
    if (produto.midias.length > 0) mostrarNoVisor(produto.midias[0], produto.nome);

    // Botão "Adicionar ao carrinho" com a quantidade escolhida (de 1 a 20)
    const botaoAdicionar = document.getElementById('btn-adicionar');
    botaoAdicionar.addEventListener('click', () => {
      const quantidade = Math.floor(Number(document.getElementById('quantidade').value));
      adicionarAoCarrinho(produto.id, Number.isFinite(quantidade) && quantidade >= 1 ? quantidade : 1);
      confirmarAdicao(botaoAdicionar);
    });

    aviso.hidden = true;
    document.getElementById('conteudo').hidden = false;
  } catch (erro) {
    aviso.textContent = erro.message;
  }
}

document.addEventListener('DOMContentLoaded', carregarProduto);
