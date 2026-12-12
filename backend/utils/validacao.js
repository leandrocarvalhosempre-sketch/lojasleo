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

// Nome da pessoa: de 2 a 100 caracteres
function validarNome(nome) {
  if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 100) {
    return 'Informe um nome com pelo menos 2 letras';
  }
  return null;
}

// Valida os dados do cadastro (inclui o aceite dos termos)
function validarCadastro({ nome, email, senha, aceitoTermos }) {
  const erroNome = validarNome(nome);
  if (erroNome) return erroNome;
  if (!emailValido(email)) return 'Informe um e-mail válido';
  const erroSenha = validarSenha(senha);
  if (erroSenha) return erroSenha;
  if (aceitoTermos !== true) {
    return 'É preciso aceitar os Termos de Uso e a Política de Privacidade';
  }
  return null;
}

// Valida os dados de um produto (o preço chega em reais, ex: 49.9)
function validarProduto({ nome, preco, estoque, categoria }) {
  if (typeof nome !== 'string' || nome.trim().length < 2) {
    return 'Informe o nome do produto (mínimo 2 letras)';
  }
  if (typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0) {
    return 'Informe um preço válido (número igual ou maior que zero)';
  }
  // Estoque é opcional: vazio/nulo = sem controle de estoque
  if (estoque !== undefined && estoque !== null && estoque !== '') {
    if (!Number.isInteger(estoque) || estoque < 0 || estoque > 1000000) {
      return 'O estoque deve ser um número inteiro (0 ou mais)';
    }
  }
  if (categoria !== undefined && categoria !== null && categoria !== '') {
    if (typeof categoria !== 'string' || categoria.trim().length > 40) {
      return 'A categoria pode ter no máximo 40 caracteres';
    }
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
  validarNome,
  validarCadastro,
  validarProduto,
  validarMensagem,
  validarTextoResposta,
};
