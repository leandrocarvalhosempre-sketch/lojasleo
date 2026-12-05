// Rotas de mensagens: enviar é público (com limite anti-spam); o resto é só do admin.
const express = require('express');
const mensagemController = require('../controllers/mensagemController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');
const { limitar } = require('../middleware/limitador');

const router = express.Router();

// Pública: no máximo 5 mensagens a cada 10 minutos por IP
router.post(
  '/',
  limitar({ maximo: 5, janelaMinutos: 10, mensagem: 'Você enviou muitas mensagens. Tente mais tarde.' }),
  mensagemController.enviar
);

// Daqui para baixo: login + perfil admin
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/', mensagemController.listar);
router.patch('/:id/lida', mensagemController.marcarLida);
router.delete('/:id', mensagemController.excluir);

module.exports = router;
