// Rotas de produtos: a vitrine é pública; criar, editar e enviar arquivos é só para admin.
// A ORDEM importa: "/admin" precisa vir antes de "/:id", senão "admin" seria lido como um id.
const express = require('express');
const produtoController = require('../controllers/produtoController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');
const regras = require('../config/midia');

const router = express.Router();

// Públicas: qualquer visitante vê os produtos ativos
router.get('/', produtoController.listarPublicos);

// Categorias para o filtro da vitrine (precisa vir antes de "/:id")
router.get('/categorias', produtoController.listarCategorias);

// Carrinho: o navegador manda os ids e recebe os dados atuais (precisa vir antes de "/:id")
router.post('/carrinho', produtoController.listarPorIds);

// Lista completa (inclui ocultos): só admin
router.get('/admin', autenticar, exigirPerfil('admin'), produtoController.listarTodos);

// Detalhe público de um produto ativo
router.get('/:id', produtoController.obterPublico);

// Daqui para baixo: login + perfil admin
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.post('/', produtoController.criar);
router.put('/:id', produtoController.atualizar);
router.delete('/:id', produtoController.excluir);
router.post('/:id/midias/upload-token', produtoController.gerarTokenMidia);
router.post('/:id/midias/blob', produtoController.registrarMidiaBlob);

// Envio de arquivo: o corpo da requisição é o arquivo "cru" (um por vez).
// express.raw entrega esse corpo como Buffer, até o limite do vídeo.
router.post(
  '/:id/midias',
  express.raw({ type: '*/*', limit: regras.maxVideoBytes + 1024 * 1024 }),
  produtoController.adicionarMidia
);
router.delete('/:id/midias/:midiaId', produtoController.removerMidia);

module.exports = router;
