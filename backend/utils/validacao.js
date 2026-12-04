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
function validarProduto({ nome, preco, imagem_url }) {
  if (typeof nome !== 'string' || nome.trim().length < 2) {
    return 'Informe o nome do produto (mínimo 2 letras)';
  }
  if (typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0) {
    return 'Informe um preço válido (número igual ou maior que zero)';
  }
  // A imagem é opcional, mas se vier precisa ser um link http ou https
  if (imagem_url && !/^https?:\/\/\S+$/i.test(imagem_url)) {
    return 'O link da imagem deve começar com http:// ou https://';
  }
  return null;
}

module.exports = { emailValido, validarSenha, validarCadastro, validarProduto };
