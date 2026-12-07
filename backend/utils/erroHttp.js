// Erro com código HTTP (400, 401, 403, 404...).
// O middleware tratamentoErros usa o "status" para responder corretamente.
// "codigo" é opcional: um nome curto que o frontend usa para reagir ao erro
// (ex: 'EMAIL_NAO_VERIFICADO' mostra o botão de reenviar e-mail).
// Exemplo de uso: throw new ErroHttp(404, 'Usuário não encontrado');
class ErroHttp extends Error {
  constructor(status, mensagem, codigo) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

module.exports = ErroHttp;
