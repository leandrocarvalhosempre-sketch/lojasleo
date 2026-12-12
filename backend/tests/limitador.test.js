// Testes do limitador de tentativas (protege login, cadastro, mensagens e pedidos).
// Não precisa de banco nem de servidor: usa requisições "de mentira".
const test = require('node:test');
const assert = require('node:assert/strict');
const { limitar } = require('../middleware/limitador');

// Simula uma requisição de um IP e devolve o erro enviado ao next() (ou undefined se passou)
function tentar(limite, ip) {
  let resultado;
  limite({ ip }, {}, (erro) => {
    resultado = erro;
  });
  return resultado;
}

test('limitador: deixa passar até o máximo e depois responde 429', () => {
  const limite = limitar({ maximo: 3, janelaMinutos: 10 });
  for (let i = 0; i < 3; i += 1) assert.equal(tentar(limite, '1.1.1.1'), undefined);

  const bloqueio = tentar(limite, '1.1.1.1');
  assert.equal(bloqueio.status, 429);
  assert.match(bloqueio.message, /Muitas tentativas/);
});

test('limitador: cada IP tem a sua própria contagem', () => {
  const limite = limitar({ maximo: 1, janelaMinutos: 10 });
  assert.equal(tentar(limite, '2.2.2.2'), undefined);
  assert.equal(tentar(limite, '2.2.2.2').status, 429);
  assert.equal(tentar(limite, '3.3.3.3'), undefined, 'outro IP não é afetado');
});

test('limitador: usa a mensagem personalizada', () => {
  const limite = limitar({ maximo: 1, janelaMinutos: 10, mensagem: 'Calma lá!' });
  tentar(limite, '4.4.4.4');
  assert.equal(tentar(limite, '4.4.4.4').message, 'Calma lá!');
});
