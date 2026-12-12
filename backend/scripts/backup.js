// Backup do banco de dados e das fotos/vídeos dos produtos.
// Uso:  npm run backup     (dentro da pasta backend, ou na raiz do projeto)
// Cria uma pasta nova em backend/backups/AAAA-MM-DD_HHMMSS com:
//   - leoagents.sqlite  (cópia consistente do banco, feita com VACUUM INTO)
//   - uploads/          (cópia das fotos e vídeos)
// Mantém só os backups mais recentes (padrão: 14). Mude com BACKUP_MANTER no .env.
// Dica: agende este comando para rodar todo dia (veja documentacao/docs/producao.md).
const fs = require('fs');
const path = require('path');
const config = require('../config');
const regrasMidia = require('../config/midia');
const db = require('../database/database');

const PASTA_BACKUPS = process.env.PASTA_BACKUPS
  ? path.resolve(process.env.PASTA_BACKUPS)
  : path.resolve(__dirname, '..', 'backups');
const MANTER = Number(process.env.BACKUP_MANTER) || 14;
const PADRAO_NOME = /^\d{4}-\d{2}-\d{2}_\d{6}$/; // só apagamos pastas com este formato

// "2026-12-07_153045" (horário do servidor, com segundos para nunca repetir o nome)
function carimbo() {
  const d = new Date();
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}_${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}`;
}

// Apaga os backups mais antigos, deixando só os "MANTER" mais novos
function limparAntigos() {
  const pastas = fs.readdirSync(PASTA_BACKUPS).filter((nome) => PADRAO_NOME.test(nome)).sort();
  const sobrando = pastas.slice(0, Math.max(0, pastas.length - MANTER));
  sobrando.forEach((nome) => fs.rmSync(path.join(PASTA_BACKUPS, nome), { recursive: true, force: true }));
  return sobrando.length;
}

async function main() {
  if (config.dbClient !== 'sqlite') {
    console.log('Este script de backup é só para SQLite. Para outros bancos use as ferramentas do próprio banco.');
    return;
  }

  const destino = path.join(PASTA_BACKUPS, carimbo());
  fs.mkdirSync(destino, { recursive: true });

  await db.conectar();
  await db.executar('VACUUM INTO ?', [path.join(destino, 'leoagents.sqlite')]);

  if (fs.existsSync(regrasMidia.pastaUploads)) {
    fs.cpSync(regrasMidia.pastaUploads, path.join(destino, 'uploads'), { recursive: true });
  }

  const apagados = limparAntigos();
  console.log(`Backup criado em: ${destino}`);
  if (apagados > 0) console.log(`Backups antigos removidos: ${apagados}`);
}

main().catch((erro) => {
  console.error('Falha no backup:', erro.message);
  process.exit(1);
});
