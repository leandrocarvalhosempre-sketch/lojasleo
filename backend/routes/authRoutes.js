// Rotas de autenticação: ligam cada URL a uma função do controller.
const express = require('express');
const authController = require('../controllers/authController');
const { autenticar } = require('../middleware/autenticacao');
const { limitar } = require('../middleware/limitador');

const router = express.Router();

// Limites por IP contra tentativas repetidas (adivinhar senha, spam de cadastro)
const limiteLogin = limitar({ maximo: 20, janelaMinutos: 15 });
const limiteCadastro = limitar({ maximo: 10, janelaMinutos: 60 });
const limiteRecuperacao = limitar({ maximo: 5, janelaMinutos: 15 });

// Rotas públicas (qualquer pessoa acessa)
router.post('/cadastro', limiteCadastro, authController.cadastrar);
router.post('/verificar-email', limiteLogin, authController.verificarEmail);
router.post('/reenviar-verificacao', limiteRecuperacao, authController.reenviarVerificacao);
router.post('/login', limiteLogin, authController.login);
router.post('/esqueci-senha', limiteRecuperacao, authController.esqueciSenha);
router.post('/redefinir-senha', limiteLogin, authController.redefinirSenha);

// Rotas da própria conta (precisam estar logado)
router.get('/perfil', autenticar, authController.perfil);
router.patch('/perfil', autenticar, authController.atualizarPerfil);
router.post('/alterar-senha', limiteLogin, autenticar, authController.alterarSenha);
router.delete('/conta', limiteLogin, autenticar, authController.excluirConta);

module.exports = router;
