// Remove o hash da senha antes de enviar um usuário para o navegador.
// Use SEMPRE que devolver dados de usuário em uma resposta.
function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    criado_em: usuario.criado_em,
  };
}

module.exports = usuarioPublico;
