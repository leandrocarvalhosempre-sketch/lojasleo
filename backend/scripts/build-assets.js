const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild');

const raiz = path.resolve(__dirname, '..', '..');

async function build() {
  const frontend = path.join(raiz, 'frontend');
  const publicDir = path.join(raiz, 'public');
  fs.cpSync(frontend, publicDir, { recursive: true, force: true });

  await esbuild.build({
    entryPoints: [path.join(raiz, 'backend', 'scripts', 'blob-upload-entry.js')],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    outfile: path.join(publicDir, 'js', 'blob-upload.js'),
  });
}

build().catch((erro) => {
  console.error('Falha ao criar o bundle de upload:', erro);
  process.exitCode = 1;
});
