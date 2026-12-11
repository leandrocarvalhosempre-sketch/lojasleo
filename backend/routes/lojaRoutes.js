const express = require('express');
const lojaController = require('../controllers/lojaController');
const { autenticar } = require('../middleware/autenticacao');
const { exigirPerfil } = require('../middleware/permissoes');

const router = express.Router();

router.get('/', lojaController.obter);
router.put('/', autenticar, exigirPerfil('admin'), lojaController.salvar);

module.exports = router;
