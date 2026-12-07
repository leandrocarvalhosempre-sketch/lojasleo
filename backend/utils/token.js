// Tokens aleatórios usados nos links enviados por e-mail (confirmar e-mail, recuperar senha).
// No banco guardamos só o HASH do token: se o banco vazar, os links não funcionam.
const crypto = require('crypto');

// Cria um token aleatório e impossível de adivinhar (64 caracteres)
function gerarToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Transforma o token em hash (SHA-256) para guardar/procurar no banco
function hashDoToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = { gerarToken, hashDoToken };
