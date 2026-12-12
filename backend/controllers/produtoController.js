// Controller de produtos: recebe a requisição, chama o service e responde.
const produtoService = require('../services/produtoService');
const midiaService = require('../services/midiaService');
const ErroHttp = require('../utils/erroHttp');

// Converte o :id da URL em número; erro 404 se não for um número válido
function lerId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ErroHttp(404, 'Produto não encontrado');
  return id;
}

// GET /api/produtos (público): produtos ativos para a loja
async function listarPublicos(req, res, next) {
  try {
    res.json({ sucesso: true, produtos: await produtoService.listarPublicos(req.query || {}) });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/produtos/categorias (público): categorias para o filtro da vitrine
async function listarCategorias(req, res, next) {
  try {
    res.json({ sucesso: true, categorias: await produtoService.listarCategorias() });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/produtos/carrinho (público)   corpo: { "ids": [1, 2, 3] }
async function listarPorIds(req, res, next) {
  try {
    res.json({ sucesso: true, produtos: await produtoService.listarPorIds(req.body.ids) });
  } catch (erro) {
    next(erro);
  }
}

// GET /api/produtos/:id (público): detalhe de um produto ativo
async function obterPublico(req, res, next) {
  try {
    const produto = await produtoService.obterPublico(lerId(req.params.id));
    res.json({ sucesso: true, produto });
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

// POST /api/produtos (admin): cria produto (nasce oculto)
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
    const produto = await produtoService.atualizar(lerId(req.params.id), req.body);
    res.json({ sucesso: true, mensagem: 'Produto atualizado', produto });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/produtos/:id (admin): exclui produto
async function excluir(req, res, next) {
  try {
    await produtoService.excluir(lerId(req.params.id));
    res.json({ sucesso: true, mensagem: 'Produto excluído' });
  } catch (erro) {
    next(erro);
  }
}

// POST /api/produtos/:id/midias (admin): envia UM arquivo (o corpo é o arquivo em si)
async function adicionarMidia(req, res, next) {
  try {
    const midia = await midiaService.adicionar(lerId(req.params.id), req.body);
    res.status(201).json({ sucesso: true, midia });
  } catch (erro) {
    next(erro);
  }
}

async function gerarTokenMidia(req, res, next) {
  try {
    const resultado = await midiaService.gerarTokenUpload(
      lerId(req.params.id),
      req.body,
      req
    );
    res.json(resultado);
  } catch (erro) {
    next(erro);
  }
}

async function registrarMidiaBlob(req, res, next) {
  try {
    const midia = await midiaService.registrarBlob(
      lerId(req.params.id),
      req.body
    );
    res.status(201).json({ sucesso: true, midia });
  } catch (erro) {
    next(erro);
  }
}

// DELETE /api/produtos/:id/midias/:midiaId (admin)
async function removerMidia(req, res, next) {
  try {
    await midiaService.remover(lerId(req.params.id), Number(req.params.midiaId));
    res.json({ sucesso: true, mensagem: 'Arquivo removido' });
  } catch (erro) {
    next(erro);
  }
}

module.exports = {
  listarPublicos,
  listarCategorias,
  listarPorIds,
  obterPublico,
  listarTodos,
  criar,
  atualizar,
  excluir,
  adicionarMidia,
  gerarTokenMidia,
  registrarMidiaBlob,
  removerMidia,
};
