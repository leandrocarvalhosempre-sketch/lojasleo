const assert = require('node:assert/strict');
const Module = require('node:module');
const { test } = require('node:test');

process.env.AMBIENTE = 'desenvolvimento';
process.env.SMTP_HOST = 'smtp.example.test';
process.env.SMTP_PORTA = '587';
process.env.SMTP_USUARIO = 'loja@example.test';
process.env.SMTP_SENHA = 'test-password';
process.env.EMAIL_REMETENTE = '';

test('usa SMTP com TLS e informa sucesso só após aceitação do destinatário', async () => {
  const carregarModulo = Module._load;
  const mensagens = [];
  let opcoesTransporte;
  let aceito = true;

  Module._load = function (request, parent, isMain) {
    if (request === 'nodemailer') {
      return {
        createTransport(opcoes) {
          opcoesTransporte = opcoes;
          return {
            async sendMail(mensagem) {
              mensagens.push(mensagem);
              return { accepted: aceito ? [mensagem.to] : [], rejected: aceito ? [] : [mensagem.to] };
            },
          };
        },
      };
    }
    return carregarModulo.call(this, request, parent, isMain);
  };

  try {
    const emailService = require('../services/emailService');
    const resultado = await emailService.enviarVerificacao({
      nome: 'Teste',
      email: 'cliente@example.test',
      link: 'https://loja.example.test/confirmar?token=abc',
    });

    assert.deepEqual(resultado, { enviado: true });
    assert.equal(opcoesTransporte.host, 'smtp.example.test');
    assert.equal(opcoesTransporte.port, 587);
    assert.equal(opcoesTransporte.requireTLS, true);
    assert.equal(opcoesTransporte.auth.user, 'loja@example.test');
    assert.equal(mensagens[0].from, 'loja@example.test');

    aceito = false;
    await assert.rejects(
      emailService.enviarVerificacao({
        nome: 'Teste',
        email: 'cliente@example.test',
        link: 'https://loja.example.test/confirmar?token=abc',
      }),
      /não aceitou o destinatário/
    );
  } finally {
    Module._load = carregarModulo;
  }
});
