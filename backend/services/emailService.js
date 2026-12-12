// Envio de e-mails. É o ÚNICO arquivo que fala com o servidor de e-mail (SMTP).
// Sem SMTP configurado no .env, nada é enviado: em desenvolvimento o e-mail
// aparece no terminal (e no logs/app.log), assim dá para testar o link.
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
      requireTLS: configEmail.porta !== 465,
      auth: { user: configEmail.usuario, pass: configEmail.senha },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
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
      // Em produção não gravamos o conteúdo (pode ter links secretos)
      logger.erro('SMTP incompleto: defina SMTP_HOST, SMTP_USUARIO e SMTP_SENHA.');
    }
    return { enviado: false };
  }

  const resultado = await obterTransporte().sendMail({
    from: configEmail.remetente,
    to: para,
    subject: assunto,
    text: texto,
    html,
  });
  if (!resultado.accepted || resultado.accepted.length === 0) {
    throw new Error('O servidor SMTP não aceitou o destinatário.');
  }
  return { enviado: true };
}

// Monta o texto e o HTML de um aviso padrão: saudação, parágrafos e um botão opcional
function montarConteudo({ nome, linhas, botao }) {
  const texto =
    `Olá, ${nome}!\n\n${linhas.join('\n\n')}` +
    (botao ? `\n\n${botao.texto}: ${botao.link}` : '') +
    '\n\n— LojasLeo';

  const html =
    `<p>Olá, ${escaparHtml(nome)}!</p>` +
    linhas.map((linha) => `<p>${escaparHtml(linha)}</p>`).join('') +
    (botao
      ? `<p><a href="${escaparHtml(botao.link)}" style="background:#e8b923;color:#000;padding:10px 18px;` +
        `border-radius:6px;text-decoration:none;font-weight:bold">${escaparHtml(botao.texto)}</a></p>` +
        `<p>Se o botão não funcionar, copie este endereço no navegador:<br>${escaparHtml(botao.link)}</p>`
      : '') +
    '<p>— LojasLeo</p>';

  return { texto, html };
}

// Envia um aviso padrão (usado por todas as mensagens automáticas da loja)
function enviarAviso({ para, assunto, nome, linhas, botao }) {
  const { texto, html } = montarConteudo({ nome, linhas, botao });
  return enviar({ para, assunto, texto, html });
}

// E-mail "confirme seu cadastro" com o link
function enviarVerificacao({ nome, email, link }) {
  return enviarAviso({
    para: email,
    assunto: 'Confirme seu e-mail - LojasLeo',
    nome,
    linhas: [
      `Para ativar sua conta na LojasLeo, use o botão abaixo (o link vale por ${config.verificacaoHoras} horas).`,
      'Se você não criou essa conta, ignore este e-mail.',
    ],
    botao: { texto: 'Confirmar meu e-mail', link },
  });
}

// E-mail "redefinir senha" com o link
function enviarRecuperacao({ nome, email, link }) {
  return enviarAviso({
    para: email,
    assunto: 'Redefinir sua senha - LojasLeo',
    nome,
    linhas: [
      `Recebemos um pedido para redefinir a senha da sua conta. Use o botão abaixo (o link vale por ${config.recuperacaoMinutos} minutos).`,
      'Se não foi você, ignore este e-mail: sua senha continua a mesma.',
    ],
    botao: { texto: 'Criar nova senha', link },
  });
}

module.exports = { enviar, enviarAviso, enviarVerificacao, enviarRecuperacao };
