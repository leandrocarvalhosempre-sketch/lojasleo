// Junta todos os arquivos de rotas da API.
// Cada recurso novo terá seu arquivo e uma linha aqui.
const express = require('express');
const saudeRoutes = require('./saudeRoutes');
const authRoutes = require('./authRoutes');
const usuarioRoutes = require('./usuarioRoutes');
const produtoRoutes = require('./produtoRoutes');
const mensagemRoutes = require('./mensagemRoutes');
const pedidoRoutes = require('./pedidoRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.use('/saude', saudeRoutes);         // /api/saude
router.use('/auth', authRoutes);           // /api/auth/...
router.use('/usuarios', usuarioRoutes);    // /api/usuarios (só admin)
router.use('/produtos', produtoRoutes);    // /api/produtos (loja + admin)
router.use('/mensagens', mensagemRoutes);  // /api/mensagens (envio público + admin)
router.use('/pedidos', pedidoRoutes);      // /api/pedidos (cliente + admin)
router.use('/admin', adminRoutes);         // /api/admin/... (só admin)

module.exports = router;
