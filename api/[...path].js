const app = require('../backend/app');
const config = require('../backend/config');
const { inicializar } = require('../backend/services/startup');

module.exports = async function handler(req, res) {
  try {
    if (config.dbClient !== 'postgres') {
      throw new Error('Na Vercel, configure DB_CLIENT=postgres e DATABASE_URL.');
    }
    await inicializar();
    return app(req, res);
  } catch (erro) {
    console.error(`[Vercel API] ${erro.message}`);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({
        sucesso: false,
        mensagem: 'O servidor não está configurado corretamente.',
      }));
    } else {
      res.end();
    }
  }
};
