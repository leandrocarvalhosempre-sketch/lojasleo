// Rotas de produtos: a lista da loja é pública; o resto é só para admin.
const express = require('express');
const produtoController = require('../controllers/produtoController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');

const router = express.Router();

// Pública: qualquer visitante vê os produtos ativos
router.get('/', produtoController.listarPublicos);

// Daqui para baixo: login + perfil admin
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/admin', produtoController.listarTodos);
router.post('/', produtoController.criar);
router.put('/:id', produtoController.atualizar);
router.delete('/:id', produtoController.excluir);

module.exports = router;
