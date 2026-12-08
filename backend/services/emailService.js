// Envio de e-mails. É o ÚNICO arquivo que fala com o servidor de e-mail (SMTP).
// Sem SMTP configurado no .env, nada é enviado: em desenvolvimento o e-mail
// aparece no terminal e em logs/app.log local, assim dá para testar o link.
const config = require('../config');
const configEmail = require('../config/email');
const logger = require('../utils/logger');

let transporte = null;

// Cria a conexão com o servidor de e-mail (só na primeira vez que for usada).
// O "require" fica aqui dentro: sem SMTP, o nodemailer nem precisa estar instalado.
function obterTransporte() {
  if (!transporte) {
    const nodemailer = require('nodemailer');
    transporte = nodemailer.createTransport({
      host: configEmail.host,
      port: configEmail.porta,
      secure: configEmail.porta === 465, // 465 usa SSL direto; 587 usa STARTTLS
      auth: { user: configEmail.usuario, pass: configEmail.senha },
    });
  }
  return transporte;
}

// Troca caracteres especiais para o texto nunca virar HTML (evita injeção no e-mail)
function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Envia um e-mail. Devolve { enviado: true/false }. Se o SMTP falhar, lança erro.
async function enviar({ para, assunto, texto, html }) {
  if (!configEmail.configurado) {
    if (config.ambiente === 'desenvolvimento') {
      logger.info(`[E-MAIL SIMULADO] Para: ${para} | Assunto: ${assunto}\n${texto}`);
    } else {
      // Em produção não gravamos o conteúdo (tem links secretos)
      logger.erro(`SMTP não configurado: e-mail para ${para} não foi enviado.`);
    }
    return { enviado: false };
  }

  await obterTransporte().sendMail({
    from: configEmail.remetente,
    to: para,
    subject: assunto,
    text: texto,
    html,
  });
  return { enviado: true };
}

// E-mail "confirme seu cadastro" com o link
function enviarVerificacao({ nome, email, link }) {
  const horas = config.verificacaoHoras;
  const texto =
    `Olá, ${nome}!\n\n` +
    `Para ativar sua conta na LojasLeo, abra o link abaixo (vale por ${horas} horas):\n${link}\n\n` +
    `Se você não criou essa conta, ignore este e-mail.`;

  const html =
    `<p>Olá, ${escaparHtml(nome)}!</p>` +
    `<p>Para ativar sua conta na LojasLeo, clique no botão abaixo (vale por ${horas} horas):</p>` +
    `<p><a href="${escaparHtml(link)}" style="background:#e8b923;color:#000;padding:10px 18px;` +
    `border-radius:6px;text-decoration:none;font-weight:bold">Confirmar meu e-mail</a></p>` +
    `<p>Se o botão não funcionar, copie este endereço no navegador:<br>${escaparHtml(link)}</p>` +
    `<p>Se você não criou essa conta, ignore este e-mail.</p>`;

  return enviar({ para: email, assunto: 'Confirme seu e-mail - LojasLeo', texto, html });
}

module.exports = { enviar, enviarVerificacao };
