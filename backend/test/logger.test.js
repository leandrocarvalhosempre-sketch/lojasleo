const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

test('registra no console sem acessar o filesystem na Vercel', () => {
  const loggerPath = path.resolve(__dirname, '../utils/logger.js');
  const script = [
    "process.env.VERCEL = '1';",
    "const fs = require('node:fs');",
    "fs.existsSync = () => { throw new Error('unexpected filesystem access'); };",
    "fs.mkdirSync = () => { throw new Error('unexpected filesystem access'); };",
    "fs.appendFileSync = () => { throw new Error('unexpected filesystem access'); };",
    `require(${JSON.stringify(loggerPath)}).info('serverless logger test');`,
  ].join('\n');

  const resultado = spawnSync(process.execPath, ['-e', script], {
    encoding: 'utf8',
  });

  assert.equal(resultado.status, 0, resultado.stderr);
  assert.match(resultado.stdout, /\[INFO\] serverless logger test/);
});
