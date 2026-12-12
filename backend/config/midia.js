// Limites e local de armazenamento das fotos e vídeos dos produtos.
// Para mudar uma regra (ex: aceitar 8 imagens), altere SÓ aqui.
// ATENÇÃO: os mesmos números aparecem em frontend/js/admin-midias.js
// (o navegador confere antes de enviar; o servidor confere de novo).
const path = require('path');

const MB = 1024 * 1024;

module.exports = {
  // Pasta onde os arquivos enviados ficam guardados no servidor
  // (PASTA_UPLOADS só é usada nos testes automáticos, para não misturar com os arquivos reais)
  pastaUploads: process.env.PASTA_UPLOADS
    ? path.resolve(process.env.PASTA_UPLOADS)
    : path.resolve(__dirname, '..', 'uploads'),
  // Endereço público dos arquivos (ex: /uploads/abc123.jpg)
  urlBase: '/uploads/',

  maxImagens: 5,
  maxVideos: 1,
  maxImagemBytes: 5 * MB,
  maxVideoBytes: 50 * MB,

  // Duração permitida do vídeo, em segundos
  videoMinSegundos: 10,
  videoMaxSegundos: 60,
};
