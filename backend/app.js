// Monta o aplicativo Express (middlewares e rotas), mas NÃO liga o servidor.
// Quem liga é o server.js. Separar assim permite que os testes usem o mesmo app.
const path = require('path');
const express = require('express');

const config = require('./config');
const regrasMidia = require('./config/midia');
const rotas = require('./routes');
const { seguranca } = require('./middleware/seguranca');
const { rotaNaoEncontrada, tratarErros } = require('./middleware/tratamentoErros');

const app = express();

// Não conta ao mundo que o site usa Express
app.disable('x-powered-by');

// Atrás de proxy/hospedagem (CONFIAR_PROXY=1), usa o IP real do visitante
if (config.confiarProxy) app.set('trust proxy', 1);

// Cabeçalhos de segurança em todas as respostas
app.use(seguranca);

// Permite ler JSON enviado no corpo das requisições (limite de 100 KB)
app.use(express.json({ limit: '100kb' }));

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

module.exports = app;
