// Regras de negócio dos produtos: validar, converter preço e montar a resposta.
const ErroHttp = require('../utils/erroHttp');
const { validarProduto } = require('../utils/validacao');
const produtoModel = require('../models/produtoModel');

// Converte reais (49.9) em centavos (4990), sem erro de arredondamento
function paraCentavos(reais) {
  return Math.round(reais * 100);
}

// Monta o produto como o frontend vai receber (preço de volta em reais)
function formatar(produto) {
  return {
    id: produto.id,
    nome: produto.nome,
    descricao: produto.descricao,
    preco: produto.preco_centavos / 100,
    imagem_url: produto.imagem_url,
    ativo: produto.ativo === 1,
    criado_em: produto.criado_em,
  };
}

// Valida os dados e devolve no formato que o model espera
function prepararDados(dados) {
  const erro = validarProduto(dados);
  if (erro) throw new ErroHttp(400, erro);

  return {
    nome: dados.nome.trim(),
    descricao: typeof dados.descricao === 'string' ? dados.descricao.trim() : null,
    precoCentavos: paraCentavos(dados.preco),
    imagemUrl: dados.imagem_url ? dados.imagem_url.trim() : null,
    ativo: dados.ativo !== false,
  };
}

// Lista para clientes (só ativos)
async function listarPublicos() {
  return (await produtoModel.listarAtivos()).map(formatar);
}

// Lista para o admin (todos)
async function listarTodos() {
  return (await produtoModel.listarTodos()).map(formatar);
}

// Cria um produto novo
async function criar(dados) {
  const id = await produtoModel.criar(prepararDados(dados));
  return formatar(await produtoModel.buscarPorId(id));
}

// Atualiza um produto existente
async function atualizar(id, dados) {
  const alterou = await produtoModel.atualizar(id, prepararDados(dados));
  if (!alterou) throw new ErroHttp(404, 'Produto não encontrado');
  return formatar(await produtoModel.buscarPorId(id));
}

// Exclui um produto
async function excluir(id) {
  if (!(await produtoModel.excluir(id))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }
}

module.exports = { listarPublicos, listarTodos, criar, atualizar, excluir };
