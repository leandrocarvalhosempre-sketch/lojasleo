// Funções de validação. Cada uma devolve uma mensagem de erro (texto)
// ou null quando está tudo certo.

// Confere se o texto parece um e-mail (algo@algo.algo)
function emailValido(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Regra de senha: mínimo de 8 caracteres
function validarSenha(senha) {
  if (typeof senha !== 'string' || senha.length < 8) {
    return 'A senha deve ter pelo menos 8 caracteres';
  }
  return null;
}

// Valida os dados do cadastro
function validarCadastro({ nome, email, senha }) {
  if (typeof nome !== 'string' || nome.trim().length < 2) {
    return 'Informe um nome com pelo menos 2 letras';
  }
  if (!emailValido(email)) return 'Informe um e-mail válido';
  return validarSenha(senha);
}

// Valida os dados de um produto (o preço chega em reais, ex: 49.9)
function validarProduto(dados = {}) {
  const { nome, preco, estoque, categoria } = dados;
  if (typeof nome !== 'string' || nome.trim().length < 2) {
    return 'Informe o nome do produto (mínimo 2 letras)';
  }
  if (typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0) {
    return 'Informe um preço válido (número igual ou maior que zero)';
  }
  if (estoque !== undefined && estoque !== null &&
      (!Number.isInteger(estoque) || estoque < 0)) {
    return 'O estoque deve ser um número inteiro igual ou maior que zero';
  }
  if (categoria !== undefined &&
      (typeof categoria !== 'string' || categoria.length > 80)) {
    return 'A categoria pode ter no máximo 80 caracteres';
  }
  return null;
}

// Valida a mensagem do "Fale conosco"
function validarMensagem({ nome, email, assunto, texto }) {
  if (typeof nome !== 'string' || nome.trim().length < 2 || nome.length > 100) {
    return 'Informe seu nome (entre 2 e 100 letras)';
  }
  if (!emailValido(email)) return 'Informe um e-mail válido';
  if (assunto && (typeof assunto !== 'string' || assunto.length > 120)) {
    return 'O assunto pode ter no máximo 120 caracteres';
  }
  if (typeof texto !== 'string' || texto.trim().length < 5 || texto.length > 2000) {
    return 'Escreva sua mensagem (entre 5 e 2000 caracteres)';
  }
  return null;
}

// Valida o texto de uma resposta numa conversa
function validarTextoResposta(texto) {
  if (typeof texto !== 'string' || texto.trim().length < 1 || texto.length > 2000) {
    return 'Escreva a resposta (até 2000 caracteres)';
  }
  return null;
}

module.exports = {
  emailValido,
  validarSenha,
  validarCadastro,
  validarProduto,
  validarMensagem,
  validarTextoResposta,
};
