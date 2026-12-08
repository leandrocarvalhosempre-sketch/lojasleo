// Rotas de pedidos. A ordem importa:
//  1) rotas do CLIENTE logado (criar, ver os seus, cancelar);
//  2) depois, rotas só do ADMIN.
const express = require('express');
const pedidoController = require('../controllers/pedidoController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');
const { limitar } = require('../middleware/limitador');

const router = express.Router();

// No máximo 10 pedidos por hora por IP (evita pedidos falsos em massa)
const limitePedido = limitar({
  maximo: 10,
  janelaMinutos: 60,
  mensagem: 'Muitos pedidos em pouco tempo. Tente novamente mais tarde.',
});

// ----- Cliente (precisa estar logado) -----
router.post('/', limitePedido, autenticar, pedidoController.criar);
router.get('/meus', autenticar, pedidoController.meus);
router.post('/meus/:id/cancelar', autenticar, pedidoController.cancelarMeu);

// ----- Admin: daqui para baixo, login + perfil admin -----
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/', pedidoController.listar);
router.patch('/:id/status', pedidoController.mudarStatus);

module.exports = router;
