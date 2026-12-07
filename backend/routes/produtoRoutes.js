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

router.post('/:id/midias/upload-token', produtoController.gerarTokenUpload);
router.post('/:id/midias/blob', produtoController.adicionarMidiaBlob);

// Upload local usa o arquivo no corpo; no Vercel, a mídia vai direto ao Blob.
if (!process.env.VERCEL) {
  router.post(
    '/:id/midias',
    express.raw({ type: '*/*', limit: regras.maxVideoBytes + 1024 * 1024 }),
    produtoController.adicionarMidia
  );
}
router.delete('/:id/midias/:midiaId', produtoController.removerMidia);

module.exports = router;
