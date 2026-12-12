// Model das configurações da loja: tabela "configuracoes" (pares chave/valor).
const db = require('../database/database');

// Devolve todas as configurações como objeto: { whatsapp: '...', frete_fixo: '10', ... }
async function listar() {
  const linhas = await db.buscarTodos('SELECT chave, valor FROM configuracoes');
  const resultado = {};
  for (const linha of linhas) resultado[linha.chave] = linha.valor;
  return resultado;
}

// Salva (cria ou atualiza) vários pares de uma vez
async function salvar(pares) {
  for (const [chave, valor] of Object.entries(pares)) {
    await db.executar(
      `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`,
      [chave, String(valor)]
    );
  }
}

module.exports = { listar, salvar };
