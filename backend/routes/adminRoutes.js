// Rotas da área administrativa: todas exigem login E perfil de administrador.
const express = require('express');
const adminController = require('../controllers/adminController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');

const router = express.Router();

router.use(autenticar);
router.use(exigirPerfil('admin'));

router.get('/resumo', adminController.resumo);

module.exports = router;
