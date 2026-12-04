// Erro com código HTTP (400, 401, 403, 404...).
// O middleware tratarErros usa o "status" para responder corretamente.
// Exemplo de uso: throw new ErroHttp(404, 'Usuário não encontrado');
class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

module.exports = ErroHttp;
