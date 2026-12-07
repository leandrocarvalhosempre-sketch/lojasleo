const path = require('path');
const express = require('express');
const cors = require('cors');

const config = require('./config');
const regrasMidia = require('./config/midia');
const logger = require('./utils/logger');
const db = require('./database/database');
const { criarTabelas } = require('./database/schema');
const { garantirAdmin } = require('./services/adminService');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratarErros } = require('./middleware/tratamentoErros');

const app = express();

// Permite que o navegador acesse a API
app.use(cors());

// Permite ler JSON enviado no corpo das requisições
app.use(express.json());

// Todas as rotas da API começam com /api
app.use('/api', rotas);

// Fotos e vídeos dos produtos: arquivos enviados pelo admin ficam em backend/uploads.
// "nosniff" impede o navegador de tratar um arquivo como outro tipo.
app.use(
  '/uploads',
  express.static(regrasMidia.pastaUploads, {
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
);

// A página inicial (http://localhost:3000) abre a loja
app.get('/', (req, res) => res.redirect('/html/loja.html'));

// Serve a pasta frontend (HTML, CSS, JS) como site
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Estes dois SEMPRE por último
app.use(rotaNaoEncontrada);
app.use(tratarErros);

// Liga o banco primeiro e só depois abre o servidor
async function iniciar() {
  await db.conectar();
  await criarTabelas();
  await garantirAdmin();
  logger.info('Banco de dados pronto');

  app.listen(config.porta, () => {
    logger.info(`Servidor rodando em http://localhost:${config.porta}`);
  });
}

iniciar().catch((erro) => {
  logger.erro(`Falha ao iniciar: ${erro.message}`);
  process.exit(1);
});
