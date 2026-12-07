const path = require('path');
const esbuild = require('esbuild');

const raiz = path.resolve(__dirname, '..', '..');

esbuild.build({
  entryPoints: [path.join(raiz, 'backend', 'scripts', 'blob-upload-entry.js')],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  outfile: path.join(raiz, 'public', 'js', 'blob-upload.js'),
}).catch((erro) => {
  console.error('Falha ao criar o bundle de upload:', erro);
  process.exitCode = 1;
});
