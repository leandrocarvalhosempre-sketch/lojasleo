// Junta todos os arquivos de rotas da API.
// Cada recurso novo terá seu arquivo e uma linha aqui.
const express = require('express');
const saudeRoutes = require('./saudeRoutes');

const router = express.Router();

// /api/saude e /api/saude/banco
router.use('/saude', saudeRoutes);

module.exports = router;
