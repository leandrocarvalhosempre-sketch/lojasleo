// Rotas de usuários: todas exigem login E perfil de administrador.
const express = require('express');
const usuarioController = require('../controllers/usuarioController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');

const router = express.Router();

// Estas duas linhas valem para TODAS as rotas abaixo
router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/', usuarioController.listar);

module.exports = router;
