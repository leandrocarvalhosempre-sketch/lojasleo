// Controller de produtos: recebe a requisição, chama o service e responde.
const produtoService = require('../services/produtoService');

// GET /api/produtos (público): produtos ativos para a loja
async function listarPublicos(req, res, next) {
  try {
    res.json({ sucesso: true, produtos: await produtoService.listarPublicos() });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/produtos/admin (admin): todos os produtos
async function listarTodos(req, res, next) {
  try {
    res.json({ sucesso: true, produtos: await produtoService.listarTodos() });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/produtos (admin): cria produto
async function criar(req, res, next) {
  try {
    const produto = await produtoService.criar(req.body);
    res.status(201).json({ sucesso: true, mensagem: 'Produto criado', produto });
  } catch (erro) {
    next(erro);
  }
}

// PUT /api/produtos/:id (admin): edita produto
async function atualizar(req, res, next) {
  try {
    const produto = await produtoService.atualizar(Number(req.params.id), req.body);
    res.json({ sucesso: true, mensagem: 'Produto atualizado', produto });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/produtos/:id (admin): exclui produto
async function excluir(req, res, next) {
  try {
    await produtoService.excluir(Number(req.params.id));
    res.json({ sucesso: true, mensagem: 'Produto excluído' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { listarPublicos, listarTodos, criar, atualizar, excluir };
