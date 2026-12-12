const fs = require('fs');
const path = require('path');
const emVercel = Boolean(process.env.VERCEL);

// Caminho da pasta e do arquivo de log
const pastaLogs = path.join(__dirname, '..', 'logs');
const arquivoLog = path.join(pastaLogs, 'app.log');

// Se a pasta logs não existir, cria
if (!emVercel && !fs.existsSync(pastaLogs)) {
  fs.mkdirSync(pastaLogs, { recursive: true });
}

// Escreve uma linha no terminal e no arquivo
function registrar(nivel, mensagem) {
  const dataHora = new Date().toISOString();
  const linha = `[${dataHora}] [${nivel}] ${mensagem}`;

  console.log(linha);
  if (!emVercel) fs.appendFileSync(arquivoLog, linha + '\n');
}

// Funções prontas para usar: logger.info('texto') e logger.erro('texto')
module.exports = {
  info: (mensagem) => registrar('INFO', mensagem),
  erro: (mensagem) => registrar('ERRO', mensagem),
};
