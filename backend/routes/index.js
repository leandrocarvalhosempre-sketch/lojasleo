// Junta todos os arquivos de rotas da API.
// Cada recurso novo terá seu arquivo e uma linha aqui.
const express = require('express');
const saudeRoutes = require('./saudeRoutes');
const authRoutes = require('./authRoutes');
const usuarioRoutes = require('./usuarioRoutes');
const produtoRoutes = require('./produtoRoutes');

const router = express.Router();

router.use('/saude', saudeRoutes);       // /api/saude
router.use('/auth', authRoutes);         // /api/auth/...
router.use('/usuarios', usuarioRoutes);  // /api/usuarios (só admin)
router.use('/produtos', produtoRoutes);  // /api/produtos (loja + admin)

module.exports = router;
