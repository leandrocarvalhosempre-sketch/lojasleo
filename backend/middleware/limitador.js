// Limitador de requisições: protege contra spam e tentativas de adivinhar senha.
// Cada IP pode fazer no máximo "maximo" requisições dentro da janela de tempo.
// Exemplo: router.post('/login', limitar({ maximo: 20, janelaMinutos: 15 }), ...)
// Observação: guarda os dados na memória do servidor (zera ao reiniciar).
// Atrás de um proxy/hospedagem, configure "trust proxy" no Express para ver o IP real.
const config = require('../config');
const ErroHttp = require('../utils/erroHttp');

function limitar({ maximo, janelaMinutos, mensagem }) {
  // SÓ PARA OS TESTES AUTOMÁTICOS (npm test): DESLIGAR_LIMITES=1 desliga os limites,
  // senão a bateria de testes, que faz muitos logins seguidos, seria bloqueada.
  // Em produção esta opção é ignorada, mesmo que alguém a ligue por engano.
  if (process.env.DESLIGAR_LIMITES === '1' && config.ambiente !== 'producao') {
    return (req, res, next) => next();
  }

  const janelaMs = janelaMinutos * 60 * 1000;
  const registros = new Map(); // IP -> { contagem, expira }

  return (req, res, next) => {
    const agora = Date.now();

    // De vez em quando limpa registros vencidos para não ocupar memória
    if (registros.size > 5000) {
      for (const [ip, dados] of registros) {
        if (dados.expira < agora) registros.delete(ip);
      }
    }

    let registro = registros.get(req.ip);
    if (!registro || registro.expira < agora) {
      registro = { contagem: 0, expira: agora + janelaMs };
      registros.set(req.ip, registro);
    }

    registro.contagem += 1;
    if (registro.contagem > maximo) {
      return next(
        new ErroHttp(429, mensagem || 'Muitas tentativas. Tente novamente em alguns minutos.')
      );
    }
    next();
  };
}

module.exports = { limitar };
