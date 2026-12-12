// Gera arquivos CSV que abrem direto no Excel brasileiro (separador ";" e acentos corretos).

// Prepara UMA célula: aspas duplicadas e proteção contra "injeção de fórmula".
// Se o texto começar com = + - @ o Excel o trataria como fórmula (risco de segurança),
// então colocamos um apóstrofo na frente.
function celula(valor) {
  let texto = valor === null || valor === undefined ? '' : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = "'" + texto;
  return '"' + texto.replace(/"/g, '""') + '"';
}

// linhas: lista de objetos | colunas: [{ titulo: 'Pedido', campo: 'id' }, ...]
function gerarCsv(linhas, colunas) {
  const cabecalho = colunas.map((c) => celula(c.titulo)).join(';');
  const corpo = linhas.map((linha) => colunas.map((c) => celula(linha[c.campo])).join(';'));
  // \uFEFF no começo faz o Excel reconhecer o UTF-8 (acentos)
  return '\uFEFF' + [cabecalho, ...corpo].join('\r\n') + '\r\n';
}

module.exports = { celula, gerarCsv };
