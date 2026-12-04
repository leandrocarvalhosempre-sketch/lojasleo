// Rotas de saúde: só liga o endereço (URL) à função do controller.
const express = require('express');
const saudeController = require('../controllers/saudeController');

const router = express.Router();

router.get('/', saudeController.saude);
router.get('/banco', saudeController.banco);

module.exports = router;
