// Rotas de mensagens. A ordem importa:
//  1) rotas do CLIENTE logado (enviar, ver as suas conversas, responder);
//  2) depois, rotas só do ADMIN.
const express = require('express');
const mensagemController = require('../controllers/mensagemController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');
const { limitar } = require('../middleware/limitador');

const router = express.Router();

// Limites por IP contra spam
const limiteEnvio = limitar({
  maximo: 5,
  janelaMinutos: 10,
  mensagem: 'Você enviou muitas mensagens. Tente mais tarde.',
});
const limiteResposta = limitar({
  maximo: 20,
  janelaMinutos: 10,
  mensagem: 'Você respondeu muitas vezes seguidas. Tente mais tarde.',
});

// ----- Cliente (precisa estar logado) -----
router.post('/', limiteEnvio, autenticar, mensagemController.enviar);
router.get('/minhas', autenticar, mensagemController.minhas);
router.get('/minhas/novas', autenticar, mensagemController.novasDoCliente);
router.post('/minhas/vistas', autenticar, mensagemController.marcarVistas);
router.post('/minhas/:id/respostas', limiteResposta, autenticar, mensagemController.responderComoCliente);

// ----- Admin: daqui para baixo, login + perfil admin -----
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/', mensagemController.listar);
router.post('/:id/respostas', mensagemController.responderComoAdmin);
router.patch('/:id/lida', mensagemController.marcarLida);
router.delete('/:id', mensagemController.excluir);

module.exports = router;
