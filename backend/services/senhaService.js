// Cuida do hash de senhas com bcryptjs.
// Hash = "embaralhamento" sem volta: guardamos o hash, nunca a senha pura.
const bcrypt = require('bcryptjs');

// Quanto maior, mais seguro e mais lento. 10 é o padrão recomendado.
const RODADAS = 10;

// Transforma a senha em hash
function gerarHash(senha) {
  return bcrypt.hash(senha, RODADAS);
}

// Confere se a senha digitada bate com o hash guardado (true ou false)
function conferir(senha, hash) {
  return bcrypt.compare(senha, hash);
}

module.exports = { gerarHash, conferir };
