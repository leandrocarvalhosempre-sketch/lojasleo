// Regras de negócio dos produtos: validar, converter preço e montar a resposta.
const ErroHttp = require('../utils/erroHttp');
const { validarProduto } = require('../utils/validacao');
const produtoModel = require('../models/produtoModel');
const midiaModel = require('../models/produtoMidiaModel');
const midiaService = require('./midiaService');

// Converte reais (49.9) em centavos (4990), sem erro de arredondamento
function paraCentavos(reais) {
  return Math.round(reais * 100);
}

// Monta o produto como o frontend vai receber (preço de volta em reais).
// "capa" é a primeira imagem. "esgotado" vale quando o produto controla estoque e acabou.
function formatar(produto, midias = []) {
  const capa = midias.find((m) => m.tipo === 'imagem');
  const controlaEstoque = produto.estoque !== null && produto.estoque !== undefined;
  return {
    id: produto.id,
    nome: produto.nome,
    descricao: produto.descricao,
    categoria: produto.categoria,
    preco: produto.preco_centavos / 100,
    estoque: controlaEstoque ? produto.estoque : null,
    esgotado: controlaEstoque && produto.estoque <= 0,
    ativo: produto.ativo === 1,
    capa: capa ? capa.url : null,
    midias,
    criado_em: produto.criado_em,
  };
}

// Formata uma lista de produtos buscando as mídias de todos de uma vez
async function formatarLista(produtos) {
  const grupos = await midiaService.agruparPorProduto(produtos.map((p) => p.id));
  return produtos.map((p) => formatar(p, grupos[p.id] || []));
}

// Valida os dados e devolve no formato que o model espera
function prepararDados(dados) {
  const erro = validarProduto(dados);
  if (erro) throw new ErroHttp(400, erro);

  const semEstoque = dados.estoque === undefined || dados.estoque === null || dados.estoque === '';
  const categoria = typeof dados.categoria === 'string' ? dados.categoria.trim() : '';

  return {
    nome: dados.nome.trim(),
    descricao: typeof dados.descricao === 'string' ? dados.descricao.trim() : null,
    precoCentavos: paraCentavos(dados.preco),
    estoque: semEstoque ? null : dados.estoque,
    categoria: categoria || null,
    ativo: dados.ativo !== false,
  };
}

// Lista para clientes (só ativos). Filtros opcionais: ?q=texto e ?categoria=nome
async function listarPublicos(filtros = {}) {
  const busca = typeof filtros.q === 'string' ? filtros.q.trim().slice(0, 80) : '';
  const categoria = typeof filtros.categoria === 'string' ? filtros.categoria.trim().slice(0, 40) : '';
  return formatarLista(await produtoModel.listarAtivos({ busca, categoria }));
}

// Categorias que aparecem como filtro na vitrine
function listarCategorias() {
  return produtoModel.listarCategorias();
}

// Lista para o admin (todos)
async function listarTodos() {
  return formatarLista(await produtoModel.listarTodos());
}

// Produtos do carrinho: recebe os ids guardados no navegador e devolve os dados ATUAIS
// (preço, nome, capa, estoque). Produtos ocultos ou excluídos simplesmente não voltam.
async function listarPorIds(ids) {
  if (!Array.isArray(ids) || ids.length > 50) {
    throw new ErroHttp(400, 'Lista de produtos inválida');
  }
  const limpos = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
  return formatarLista(await produtoModel.listarAtivosPorIds(limpos));
}

// Detalhe de UM produto para a página do produto (só se estiver ativo)
async function obterPublico(id) {
  const produto = await produtoModel.buscarPorId(id);
  if (!produto || produto.ativo !== 1) throw new ErroHttp(404, 'Produto não encontrado');
  return formatar(produto, (await midiaService.agruparPorProduto([id]))[id] || []);
}

// Cria um produto. Ele nasce OCULTO: só pode ser publicado depois de ter imagem.
async function criar(dados) {
  const id = await produtoModel.criar({ ...prepararDados(dados), ativo: false });
  return formatar(await produtoModel.buscarPorId(id));
}

// Atualiza um produto existente
async function atualizar(id, dados) {
  const novos = prepararDados(dados);

  if (!(await produtoModel.buscarPorId(id))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }

  // Regra da loja: produto visível precisa ter pelo menos 1 imagem
  if (novos.ativo && (await midiaModel.contarPorTipo(id)).imagens === 0) {
    throw new ErroHttp(400, 'Adicione pelo menos 1 imagem antes de deixar o produto visível na loja');
  }

  await produtoModel.atualizar(id, novos);
  const midias = (await midiaService.agruparPorProduto([id]))[id] || [];
  return formatar(await produtoModel.buscarPorId(id), midias);
}

// Exclui um produto e apaga os arquivos dele do disco
async function excluir(id) {
  const midias = await midiaService.listarArquivosDoProduto(id);

  if (!(await produtoModel.excluir(id))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }
  for (const midia of midias) await midiaService.apagarArquivo(midia.arquivo);
}

module.exports = {
  listarPublicos,
  listarCategorias,
  listarTodos,
  listarPorIds,
  obterPublico,
  criar,
  atualizar,
  excluir,
};
