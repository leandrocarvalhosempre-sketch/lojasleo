const path = require('path');
const express = require('express');
const cors = require('cors');

const regrasMidia = require('./config/midia');
const { inicializar } = require('./services/startup');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratarErros } = require('./middleware/tratamentoErros');

const app = express();

app.use(cors());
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
  app.use(
    '/uploads',
    express.static(regrasMidia.pastaUploads, {
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    })
  );
}

app.get('/', (req, res) => res.redirect('/html/loja.html'));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;
