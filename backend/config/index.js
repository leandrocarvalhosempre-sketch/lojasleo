// Carrega as variáveis do arquivo .env para process.env
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const ambiente =
  process.env.AMBIENTE || (process.env.VERCEL ? 'producao' : 'desenvolvimento');

// Em produção é proibido usar o segredo padrão: seria uma falha de segurança
if (
  ambiente === 'producao' &&
  (!process.env.JWT_SEGREDO ||
    process.env.JWT_SEGREDO === 'segredo-apenas-para-desenvolvimento' ||
    process.env.JWT_SEGREDO === 'troque-este-segredo-por-um-texto-longo-e-aleatorio')
) {
  throw new Error('Defina um JWT_SEGREDO forte antes de rodar em produção.');
}

// Objeto com todas as configurações do sistema.
// Se a variável não existir no .env, usamos o valor padrão (depois do ||).
const config = {
  porta: process.env.PORTA || 3000,
  ambiente,

  // SQLite localmente e Postgres persistente na Vercel.
  dbClient: process.env.DB_CLIENT || (process.env.VERCEL ? 'postgres' : 'sqlite'),

  // Onde fica o arquivo do SQLite (relativo à pasta backend)
  dbArquivo: process.env.DB_ARQUIVO || 'database/leoagents.sqlite',
  databaseUrl:
    process.env.DATABASE_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    '',
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || '',
  blobConfigurado: Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
  ),

  // Autenticação (JWT)
  jwtSegredo: process.env.JWT_SEGREDO || 'segredo-apenas-para-desenvolvimento',
  jwtExpiracao: process.env.JWT_EXPIRACAO || '1d',

  // Quantos minutos o link de recuperação de senha vale
  recuperacaoMinutos: 30,

  // Quantas horas o link de confirmação de e-mail vale
  verificacaoHoras: 24,

  // Endereço público do site (usado nos links enviados por e-mail)
  urlSite: (process.env.URL_SITE || `http://localhost:${process.env.PORTA || 3000}`).replace(/\/$/, ''),

  // Conta do administrador (criada automaticamente ao ligar o servidor)
  adminNome: process.env.ADMIN_NOME || 'Administrador',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminSenha: process.env.ADMIN_SENHA || '',
};

// Exporta para que outros arquivos possam usar com require()
module.exports = config;
