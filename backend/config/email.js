// Configuração do envio de e-mails (SMTP). Tudo vem do arquivo .env.
// Se SMTP_HOST, SMTP_USUARIO e SMTP_SENHA não estiverem preenchidos,
// "configurado" fica false e o sistema NÃO envia e-mails de verdade.
require('dotenv').config();

const host = process.env.SMTP_HOST || '';
const usuario = process.env.SMTP_USUARIO || '';
const senha = process.env.SMTP_SENHA || '';

module.exports = {
  host,
  porta: Number(process.env.SMTP_PORTA) || 587,
  usuario,
  senha,
  remetente: process.env.EMAIL_REMETENTE || '"LojasLeo" <nao-responda@lojasleo.local>',
  configurado: Boolean(host && usuario && senha),
};
