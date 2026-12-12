// Em desenvolvimento, devolve o token apenas se o SMTP estiver ausente ou falhar,
// para que a conta de teste ainda possa ser confirmada. Em produção nunca o expõe.
const config = require('../config');
const configEmail = require('../config/email');

function tokenParaDesenvolvimento(token, envioFalhou = false) {
  return config.ambiente === 'desenvolvimento' &&
    (!configEmail.configurado || envioFalhou)
    ? token
    : undefined;
}

module.exports = { tokenParaDesenvolvimento };
