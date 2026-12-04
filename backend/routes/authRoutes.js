// Rotas de autenticação: ligam cada URL a uma função do controller.
const express = require('express');
const authController = require('../controllers/authController');
const { autenticar } = require('../middleware/autenticacao');

const router = express.Router();

// Rotas públicas (qualquer pessoa acessa)
router.post('/cadastro', authController.cadastrar);
router.post('/login', authController.login);
router.post('/esqueci-senha', authController.esqueciSenha);
router.post('/redefinir-senha', authController.redefinirSenha);

// Rota protegida (precisa estar logado)
router.get('/perfil', autenticar, authController.perfil);

module.exports = router;
