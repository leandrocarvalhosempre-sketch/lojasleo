const test = require('node:test');
const assert = require('node:assert/strict');
const { limitar } = require('../middleware/limitador');

function tentar(limite, ip) {
  let resultado;
  limite({ ip }, {}, (erro) => {
    resultado = erro;
  });
  return resultado;
}

test('limitador permite até o máximo e bloqueia a próxima requisição', () => {
  const limite = limitar({ maximo: 3, janelaMinutos: 10 });
  for (let i = 0; i < 3; i += 1) {
    assert.equal(tentar(limite, '192.0.2.1'), undefined);
  }

  const bloqueio = tentar(limite, '192.0.2.1');
  assert.equal(bloqueio.status, 429);
  assert.match(bloqueio.message, /Muitas tentativas/);
});

test('limitador mantém contagens separadas por endereço IP', () => {
  const limite = limitar({ maximo: 1, janelaMinutos: 10 });
  assert.equal(tentar(limite, '192.0.2.2'), undefined);
  assert.equal(tentar(limite, '192.0.2.2').status, 429);
  assert.equal(tentar(limite, '192.0.2.3'), undefined);
});

test('limitador aceita mensagem personalizada', () => {
  const limite = limitar({
    maximo: 1,
    janelaMinutos: 10,
    mensagem: 'Calma lá!',
  });
  tentar(limite, '192.0.2.4');
  assert.equal(tentar(limite, '192.0.2.4').message, 'Calma lá!');
});
