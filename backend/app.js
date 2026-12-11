const path = require('path');
const express = require('express');
const cors = require('cors');

const { inicializar } = require('./services/startup');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratarErros } = require('./middleware/tratamentoErros');
const { seguranca } = require('./middleware/seguranca');

const app = express();

app.use(cors());
app.use(seguranca);
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await inicializar();
    next();
  } catch (erro) {
    next(erro);
  }
});

app.use('/api', rotas);

if (!process.env.VERCEL) {
  const regrasMidia = require('./config/midia');
  app.use(
    '/uploads',
    express.static(regrasMidia.pastaUploads, {
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    })
  );
}

app.get('/', (req, res) => res.redirect('/html/loja.html'));
if (!process.env.VERCEL) {
  app.get('/js/blob-upload.js', (req, res, next) => {
    res.sendFile(
      path.join(__dirname, '..', 'public', 'js', 'blob-upload.js'),
      (erro) => {
        if (erro) next(erro);
      }
    );
  });
}
app.use(
  express.static(
    path.join(__dirname, '..', process.env.VERCEL ? 'public' : 'frontend')
  )
);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;
