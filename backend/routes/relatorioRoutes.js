// Rotas dos relatórios: todas exigem login E perfil de administrador.
const express = require('express');
const relatorioController = require('../controllers/relatorioController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');

const router = express.Router();

router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/vendas', relatorioController.vendas);
router.get('/pedidos.csv', relatorioController.pedidosCsv);

module.exports = router;
