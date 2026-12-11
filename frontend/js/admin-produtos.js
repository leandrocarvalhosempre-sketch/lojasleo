// admin-produtos.js - seção "Produtos": lista, busca, novo, editar, fotos/vídeo, ocultar e excluir.
// Depende de api.js, utilidades.js, admin-midias.js e admin-menu.js (função mostrarAviso).

const areaLista = document.getElementById('produtos-lista-area');
const areaForm = document.getElementById('produtos-form-area');
const formProduto = document.getElementById('form-produto');
const tabelaProdutos = document.getElementById('tabela-produtos');
const campoBusca = document.getElementById('busca-produto');
const tituloForm = document.getElementById('titulo-form');
const inputImagens = document.getElementById('prod-imagens');
const inputVideo = document.getElementById('prod-video');
const galeria = document.getElementById('prod-galeria');

// Produtos carregados do servidor
let listaProdutos = [];
// Id do produto em edição (null = estamos criando um novo)
let idEmEdicao = null;

// Produto que está aberto no formulário (ou null)
function produtoEmEdicao() {
  return idEmEdicao ? listaProdutos.find((p) => p.id === idEmEdicao) : null;
}

// Quantas mídias de certo tipo ('imagem' ou 'video') o produto tem
function contarMidias(produto, tipo) {
  return produto.midias.filter((m) => m.tipo === tipo).length;
}

// Alterna entre a lista e o formulário
function mostrarLista() {
  areaLista.hidden = false;
  areaForm.hidden = true;
}
function mostrarFormulario() {
  areaLista.hidden = true;
  areaForm.hidden = false;
}

// Redesenha a galeria de fotos/vídeo do produto em edição
function atualizarGaleria() {
  const produto = produtoEmEdicao();
  desenharGaleriaAdmin(galeria, produto ? produto.midias : [], removerMidia);
}

// Abre o formulário vazio para cadastrar um produto novo
function novoProduto() {
  formProduto.reset(); // também limpa os campos de arquivo
  idEmEdicao = null;
  document.getElementById('prod-ativo').checked = true;
  tituloForm.textContent = 'Novo produto';
  atualizarGaleria();
  mostrarFormulario();
  document.getElementById('prod-nome').focus();
}

// Abre o formulário preenchido com um produto existente
function iniciarEdicao(produto) {
  formProduto.reset();
  idEmEdicao = produto.id;
  document.getElementById('prod-nome').value = produto.nome;
  document.getElementById('prod-preco').value = produto.preco;
  document.getElementById('prod-descricao').value = produto.descricao || '';
  document.getElementById('prod-estoque').value = produto.estoque === null ? '' : produto.estoque;
  document.getElementById('prod-categoria').value = produto.categoria || '';
  document.getElementById('prod-ativo').checked = produto.ativo;
  tituloForm.textContent = 'Editando: ' + produto.nome;
  atualizarGaleria();
  mostrarFormulario();
}

// Linha da tabela: miniatura + nome, preço, status e botões
function criarLinhaProduto(produto) {
  const linha = criarElemento('tr');

  const celulaNome = criarElemento('td');
  const bloco = criarElemento('div', 'd-flex align-items-center gap-2');
  if (produto.capa) {
    const capa = criarElemento('img', 'miniatura-tabela');
    capa.src = produto.capa;
    capa.alt = '';
    bloco.appendChild(capa);
  }
  const textos = criarElemento('div');
  textos.appendChild(criarElemento('div', '', produto.nome));
  const imagens = contarMidias(produto, 'imagem');
  const temVideo = contarMidias(produto, 'video') > 0;
  const estoque = produto.estoque === null ? 'sem controle de estoque' : 'estoque: ' + produto.estoque;
  const categoria = produto.categoria ? ' \u00b7 ' + produto.categoria : '';
  textos.appendChild(
    criarElemento('div', 'small text-muted', imagens + ' imagem(ns)' + (temVideo ? ' + vídeo' : '') + ' \u00b7 ' + estoque + categoria)
  );
  bloco.appendChild(textos);
  celulaNome.appendChild(bloco);

  const celulaStatus = criarElemento('td');
  celulaStatus.appendChild(
    criarElemento(
      'span',
      'badge ' + (produto.ativo ? 'text-bg-success' : 'text-bg-secondary'),
      produto.ativo ? 'Ativo' : 'Oculto'
    )
  );

  const celulaAcoes = criarElemento('td', 'text-end text-nowrap');
  celulaAcoes.append(
    criarBotao('Editar', 'btn-outline-primary me-1', () => iniciarEdicao(produto)),
    criarBotao(produto.ativo ? 'Ocultar' : 'Mostrar', 'btn-outline-secondary me-1', () =>
      alternarVisibilidade(produto)
    ),
    criarBotao('Excluir', 'btn-outline-danger', () => excluirProduto(produto))
  );

  linha.append(celulaNome, criarElemento('td', '', moeda.format(produto.preco)), celulaStatus, celulaAcoes);
  return linha;
}

// Desenha a tabela (respeitando o texto digitado na busca)
function desenharTabela() {
  const termo = campoBusca.value.trim().toLowerCase();
  const filtrados = listaProdutos.filter((p) => p.nome.toLowerCase().includes(termo));

  document.getElementById('produtos-contagem').textContent = '(' + filtrados.length + ')';
  tabelaProdutos.replaceChildren();

  if (filtrados.length === 0) {
    const linhaVazia = criarElemento('tr');
    const celula = criarElemento('td', 'text-muted text-center py-4', 'Nenhum produto encontrado.');
    celula.colSpan = 4;
    linhaVazia.appendChild(celula);
    tabelaProdutos.appendChild(linhaVazia);
    return;
  }
  filtrados.forEach((produto) => tabelaProdutos.appendChild(criarLinhaProduto(produto)));
}

// Busca os produtos no servidor (rota do admin: traz também os ocultos)
async function buscarProdutos() {
  listaProdutos = (await api('GET', '/produtos/admin')).produtos;
  atualizarSugestoesDeCategoria();
  desenharTabela();
}

// Busca e mostra a lista
async function carregarProdutos() {
  await buscarProdutos();
  mostrarLista();
}

// Mostra ou esconde o produto na loja, sem abrir o formulário
async function alternarVisibilidade(produto) {
  try {
    await api('PUT', '/produtos/' + produto.id, {
      nome: produto.nome,
      descricao: produto.descricao,
      preco: produto.preco,
      estoque: produto.estoque,
      categoria: produto.categoria,
      ativo: !produto.ativo,
    });
    mostrarAviso(produto.ativo ? 'Produto ocultado da loja' : 'Produto visível na loja', 'success');
    await carregarProdutos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Remove uma foto ou o vídeo do produto que está em edição
async function removerMidia(midia) {
  if (!window.confirm('Remover este arquivo?')) return;
  try {
    await api('DELETE', '/produtos/' + idEmEdicao + '/midias/' + midia.id);
    await buscarProdutos();
    atualizarGaleria();
    mostrarAviso('Arquivo removido', 'success');
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Exclui o produto (e os arquivos dele) depois de pedir confirmação
async function excluirProduto(produto) {
  if (!window.confirm('Excluir "' + produto.nome + '" e todas as fotos/vídeo dele?')) return;
  try {
    await api('DELETE', '/produtos/' + produto.id);
    mostrarAviso('Produto excluído', 'success');
    await carregarProdutos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Salvar: confere os arquivos, cria o produto (se for novo), envia os arquivos
// e só então aplica os dados finais (o produto só fica visível com imagem).
formProduto.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const botaoSalvar = formProduto.querySelector('button[type=submit]');
  botaoSalvar.disabled = true;
  botaoSalvar.textContent = 'Salvando...';
  let idCriado = null;

  try {
    const imagens = [...inputImagens.files];
    const video = inputVideo.files[0] || null;
    const atual = produtoEmEdicao();
    const dados = {
      nome: document.getElementById('prod-nome').value,
      descricao: document.getElementById('prod-descricao').value,
      preco: Number(document.getElementById('prod-preco').value),
      estoque: lerEstoqueDoFormulario(),
      categoria: document.getElementById('prod-categoria').value.trim(),
      ativo: document.getElementById('prod-ativo').checked,
    };

    const erroArquivos = await validarSelecao({
      imagens,
      video,
      jaImagens: atual ? contarMidias(atual, 'imagem') : 0,
      jaVideo: atual ? contarMidias(atual, 'video') > 0 : false,
      visivel: dados.ativo,
    });
    if (erroArquivos) throw new Error(erroArquivos);

    let id = idEmEdicao;
    if (!id) {
      id = (await api('POST', '/produtos', dados)).produto.id; // nasce oculto
      idCriado = id;
    }
    await enviarArquivos(id, imagens, video);
    await api('PUT', '/produtos/' + id, dados);

    mostrarAviso(idEmEdicao ? 'Produto atualizado' : 'Produto criado', 'success');
    await carregarProdutos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
    // Se o produto chegou a ser criado, abre ele em edição para tentar de novo
    if (idCriado) {
      await buscarProdutos();
      const criado = listaProdutos.find((p) => p.id === idCriado);
      if (criado) iniciarEdicao(criado);
    }
  } finally {
    botaoSalvar.disabled = false;
    botaoSalvar.textContent = 'Salvar';
  }
});

// Estoque digitado no formulário: vazio = sem controle (nulo); senão, um número inteiro
function lerEstoqueDoFormulario() {
  const texto = document.getElementById('prod-estoque').value.trim();
  return texto === '' ? null : Number(texto);
}

// Sugere, ao digitar a categoria, as categorias que já existem
function atualizarSugestoesDeCategoria() {
  const nomes = [...new Set(listaProdutos.map((p) => p.categoria).filter(Boolean))].sort();
  document.getElementById('lista-categorias').replaceChildren(
    ...nomes.map((nome) => {
      const opcao = criarElemento('option');
      opcao.value = nome;
      return opcao;
    })
  );
}

document.getElementById('btn-novo-produto').addEventListener('click', novoProduto);
document.getElementById('btn-cancelar').addEventListener('click', mostrarLista);
campoBusca.addEventListener('input', desenharTabela);
