// Lê a duração (em segundos) de um vídeo MP4 sem precisar de programas externos.
// Um MP4 é uma sequência de "caixas" (boxes): cada uma tem tamanho + nome.
// A caixa "moov" guarda um resumo e, dentro dela, a "mvhd" tem a duração.

// Lê o cabeçalho de uma caixa na posição "pos". Devolve null se estiver quebrada.
function lerCaixa(buffer, pos, fim) {
  if (pos + 8 > fim) return null;

  let tamanho = buffer.readUInt32BE(pos);
  const tipo = buffer.toString('ascii', pos + 4, pos + 8);
  let cabecalho = 8;

  if (tamanho === 1) {
    // Tamanho grande (64 bits) vem logo depois do nome
    if (pos + 16 > fim) return null;
    tamanho = Number(buffer.readBigUInt64BE(pos + 8));
    cabecalho = 16;
  } else if (tamanho === 0) {
    tamanho = fim - pos; // caixa vai até o fim do arquivo
  }

  if (tamanho < cabecalho || pos + tamanho > fim) return null;
  return { tipo, inicio: pos + cabecalho, fim: pos + tamanho };
}

// Procura uma caixa com certo nome entre "inicio" e "fim"
function acharCaixa(buffer, inicio, fim, tipo) {
  let pos = inicio;
  while (pos < fim) {
    const caixa = lerCaixa(buffer, pos, fim);
    if (!caixa) return null;
    if (caixa.tipo === tipo) return caixa;
    pos = caixa.fim;
  }
  return null;
}

// Devolve a duração em segundos, ou null se não conseguir ler
function duracaoMp4(buffer) {
  try {
    const moov = acharCaixa(buffer, 0, buffer.length, 'moov');
    if (!moov) return null;
    const mvhd = acharCaixa(buffer, moov.inicio, moov.fim, 'mvhd');
    if (!mvhd) return null;

    const versao = buffer[mvhd.inicio];
    let escala;
    let duracao;
    if (versao === 1) {
      escala = buffer.readUInt32BE(mvhd.inicio + 20);
      duracao = Number(buffer.readBigUInt64BE(mvhd.inicio + 24));
    } else {
      escala = buffer.readUInt32BE(mvhd.inicio + 12);
      duracao = buffer.readUInt32BE(mvhd.inicio + 16);
    }

    return escala > 0 ? duracao / escala : null;
  } catch (erro) {
    return null; // arquivo curto ou corrompido
  }
}

module.exports = { duracaoMp4 };
